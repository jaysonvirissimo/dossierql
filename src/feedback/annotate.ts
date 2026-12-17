import type { ResultError } from "../engine/mission.ts";
import { isUnionType } from "graphql";
import { isUndocumented, schemaFor } from "../graphql/schema.ts";
import { MAX_CLEARANCE } from "../graphql/sdl.ts";

/** Whether a type is a union, which lists no fields of its own. */
function isUnion(type: string): boolean {
  return isUnionType(schemaFor(MAX_CLEARANCE).getType(type));
}

/**
 * The records clerk's note beneath an error. A note says where to look and
 * is worded as a suggestion. It never contains the text to type, and it
 * never replaces the original error (SDD 3.9). Notes follow the wording
 * rules of SDD 5.7: each says who does what and repeats what it refers to.
 */
interface Rule {
  test: RegExp;
  note: (
    match: RegExpExecArray,
    error: ResultError,
    aliasAvailable: boolean,
    blockStrings: boolean,
  ) => string;
}

function near(error: ResultError): string {
  return error.line === undefined ? "" : ` near line ${String(error.line)}`;
}

const VALUE_KIND =
  "The value you gave is not of the kind that this argument takes. Text goes in double quotes.";

const RULES: Rule[] = [
  {
    test: /braces(?: after "\w+")? are empty\.$|^Syntax Error: Expected Name, found "?\}"?/,
    note: (_m, e) =>
      `A pair of braces${near(e)} has no field inside it. A line that starts with # is a comment, and a comment does not count as a field. The clerk suggests asking for at least one field inside those braces.`,
  },
  {
    test: /^Syntax Error: Unterminated string/,
    note: (_m, e, _a, blockStrings) =>
      `A quotation mark${near(e)} is opened and never closed. Text needs a quotation mark at both ends.${
        blockStrings
          ? " Text that holds quotation marks of its own, or runs over several lines, can go in a block string, with three quotation marks at each end."
          : ""
      }`,
  },
  {
    test: /^Syntax Error: Expected ":", found (?:String|Name) /,
    note: (_m, e, _a, blockStrings) =>
      `The clerk expected a colon${near(e)}. Either a box or an argument there lacks the colon between its name and its value, or a string ended early: a quotation mark inside the text closes the string, and the clerk reads the words after it as something else. A quotation mark inside text needs a backslash in front of it, as in \\".${
        blockStrings
          ? " Or the whole text can go in a block string, with three quotation marks at each end. The glossary entry for a block string shows how."
          : ""
      }`,
  },
  {
    test: /^Syntax Error: Expected "on"/,
    note: (_m, e) =>
      `A fragment${near(e)} has to say which type of record it is written for. The type goes between the fragment's name and its braces. The glossary entry for a fragment shows how.`,
  },
  {
    test: /^Syntax Error: Unexpected Name/,
    note: (_m, e) =>
      `The clerk does not recognise the word${near(e)} in that position. A request begins with the word query. Anything you define after the query's closing brace also begins with a word the archive knows. The glossary shows how each is written.`,
  },
  {
    // A JSON habit: the key of a field written in quotation marks.
    test: /^Syntax Error: Expected Name, found String "([^"]*)"/,
    note: (m, e) =>
      `The clerk found "${m[1] ?? ""}" in quotation marks${near(e)}, where a field belongs. In JSON every key has quotation marks around it, but in GraphQL a field has none. If ${m[1] ?? "that word"} is a field, the clerk suggests taking the quotation marks off it. If it is a value inside parentheses, it needs a name and a colon in front of it.`,
  },
  {
    // A JavaScript habit: a dot between a field and a field inside it.
    test: /^Syntax Error: Unexpected character: "\."/,
    note: (_m, e) =>
      `The clerk found a dot${near(e)}. In JavaScript a dot reaches a property inside another value, but GraphQL has no dots between fields. To reach a field inside a record, you ask for the outer field and then write the inner field inside a pair of braces after it.`,
  },
  {
    test: /^Syntax Error: Unexpected "\}"/,
    note: (_m, e) =>
      `The request has a closing brace${near(e)} with no opening brace to match it. The editor adds a closing brace each time you type an opening brace, so a closing brace you type yourself can be one too many. The clerk suggests deleting the extra closing brace.`,
  },
  {
    test: /^Syntax Error:/,
    note: (_m, e) =>
      `The clerk could not read the request${near(e)}. It may help to count the braces and parentheses, and to check that each one you opened is also closed.`,
  },
  {
    test: /^Cannot query field "fragment" on type/,
    note: () =>
      "A fragment is not a field, so you cannot define one inside the query's braces. You define a fragment after the query's closing brace, and you use the fragment inside the braces.",
  },
  {
    // Only an interface or a union gets this suggestion, so only from
    // clearance 7 does the note speak of a kind of record.
    test: /^Cannot query field "(\w+)" on type "(\w+)"\. Did you mean to use an inline fragment on (.+)\?$/,
    note: (m) => {
      const kinds = [...String(m[3]).matchAll(/"(\w+)"/g)].map((k) =>
        String(k[1]),
      );
      const which =
        kinds.length === 1
          ? `${String(kinds[0])} has it`
          : `${kinds.join(" and ")} have it`;
      if (isUnion(String(m[2]))) {
        return `${String(m[2])} is a union, so it lists no fields of its own. Every field you ask for inside it goes in an inline fragment for one kind of record. ${which.replace(/ it$/, "")} "${String(m[1])}". The glossary entry for a union shows how.`;
      }
      return `Not every kind of ${String(m[2])} has "${String(m[1])}". ${which}. To ask for a field that belongs to one kind, put the field inside an inline fragment for that kind. The glossary entry for an inline fragment shows how.`;
    },
  },
  {
    test: /^Fragment cannot be spread here as objects of type "(\w+)" can never be of type "(\w+)"/,
    note: (m) =>
      `The inline fragment for ${String(m[2])} stands inside a field that returns ${String(m[1])} records, and a record of type ${String(m[1])} is never of type ${String(m[2])}. An inline fragment goes inside a field that can return ${String(m[2])} records. The documentation panel lists the kinds of record that each interface and each union stands for.`,
  },
  {
    test: /^Within OneOf Input Object type "(\w+)", exactly one field must be specified/,
    note: (m) =>
      `${String(m[1])} is marked @oneOf, so you fill exactly one of its boxes, with a value that is not null. This form fills more than one box, or none. The documentation panel lists the boxes of ${String(m[1])}.`,
  },
  {
    test: /^Expected value of type "(\w+)!?" to include required field "(\w+)"/,
    note: (m) =>
      `The form ${String(m[1])} has a box "${String(m[2])}" that must be filled, and this form leaves it out. You fill a box inside the form's braces: its name, a colon, and a value.`,
  },
  {
    test: /^Expected value of type "(\w+)!?" not to include unknown field "(\w+)"/,
    note: (m) =>
      `The form ${String(m[1])} has no box called "${String(m[2])}". The documentation panel lists the boxes of ${String(m[1])}.`,
  },
  {
    test: /^Expected value of type "(\w+)!?" to be an object, found/,
    note: (m) =>
      `This argument takes a form, ${String(m[1])}, and a form is written in braces, with each box inside as its name, a colon, and a value. The glossary entry for an input object shows how.`,
  },
  {
    test: /^Cannot query field "(requestSearchWarrant|requestWarrant)" on type "Query"/,
    note: (m) =>
      `"${String(m[1])}" files an application, so it is a field of Mutation, not of Query. A request that files paperwork starts with the word mutation instead of query.`,
  },
  {
    test: /^The police list holds no premises "([^"]*)"/,
    note: (m) =>
      `The magistrate found no premises with the reference "${String(m[1])}" on the police list, so nothing was filed for that search. The query field premises, and premises on a city, give each reference as the police wrote it.`,
  },
  {
    test: /^Cannot query field "(fileExpenseClaim|fileTravelOrder)" on type "Query"/,
    note: (m) =>
      `"${String(m[1])}" files paperwork, so it is a field of Mutation, not of Query. A request that files paperwork starts with the word mutation instead of query. The glossary entry for a mutation shows how.`,
  },
  {
    test: /^Cannot query field "(\w+)" on type "(\w+)"/,
    note: (m) =>
      isUnion(String(m[2]))
        ? `${String(m[2])} is a union, so it lists no fields of its own, and no kind of record in ${String(m[2])} has "${String(m[1])}". Every field you ask for inside it goes in an inline fragment for one kind. The documentation panel lists the kinds, and the fields of each kind.`
        : isUndocumented(String(m[2]))
          ? `The archive keeps no "${String(m[1])}" on ${String(m[2])}. ${String(m[2])} is not in the documentation panel, but the archive can describe ${String(m[2])} itself. The glossary entry for introspection shows how to ask which fields ${String(m[2])} has.`
          : `The archive keeps no "${String(m[1])}" on ${String(m[2])}. The documentation panel lists the fields that ${String(m[2])} does have.`,
  },
  {
    test: /^Field "(\w+)" of type "([^"]+)" must have a selection of subfields/,
    note: (m) =>
      `"${String(m[1])}" returns a record, not a single value. The clerk asks which of that record's fields you want. They go in braces after "${String(m[1])}".`,
  },
  {
    test: /^Field "(\w+)" must not have a selection since type "([^"]+)" has no subfields/,
    note: (m) =>
      `"${String(m[1])}" is a single value with nothing inside it to open. The clerk suggests removing the braces after "${String(m[1])}".`,
  },
  {
    test: /^Fields "(\w+)" conflict because they have differing arguments/,
    note: (m, _e, aliasAvailable) =>
      `You asked for "${String(m[1])}" more than once with different values. Both answers would have the same field name in the response. ${
        aliasAvailable
          ? "The clerk suggests an alias in front of each one. The glossary entry for an alias shows how to write one."
          : `The clerk suggests asking for "${String(m[1])}" once per transmission. Keep one lookup in this query and transmit the other separately.`
      }`,
  },
  {
    test: /^Fields "(\w+)" conflict/,
    note: (m, _e, aliasAvailable) =>
      `Two fields in the request would both come back as "${String(m[1])}", with different contents. ${
        aliasAvailable
          ? "The clerk suggests an alias in front of one of the two."
          : "The clerk suggests asking for the two fields in separate transmissions."
      }`,
  },
  {
    test: /^Unknown argument "(\w+)" on field "([\w.]+)"/,
    note: (m) =>
      `${String(m[2])} does not take "${String(m[1])}". The documentation panel shows the arguments that ${String(m[2])} accepts.`,
  },
  {
    test: /^Field "(\w+)" argument "(\w+)" of type "[^"]+" is required/,
    note: (m) =>
      `The clerk cannot tell which record you want. "${String(m[1])}" needs a value for "${String(m[2])}", in parentheses after "${String(m[1])}".`,
  },
  {
    test: /^Argument "[\w.]*\((\w+):\)" of (?:required )?type "[^"]+" is required/,
    note: (m) =>
      `The clerk cannot tell which record you want. The field needs a value for "${String(m[1])}", in parentheses after the field.`,
  },
  {
    test: /^Unknown directive "@(\w+)"/,
    note: (m) =>
      `The archive knows nothing called "@${String(m[1])}". The word after an @ is a directive, and the archive knows only a few of them. The clerk suggests checking the spelling of the word after the @.`,
  },
  {
    test: /^Directive "@(\w+)" may not be used on (\w+)\./,
    note: (m) =>
      m[1] === "include" || m[1] === "skip"
        ? `"@${String(m[1])}" cannot stand here. It goes after a field, after a fragment spread, or after the three dots of an inline fragment, and the clerk suggests moving it to one of those places.`
        : `"@${String(m[1])}" cannot stand at this place in a request.`,
  },
  {
    test: /^The directive "@(\w+)" can only be used once at this location\./,
    note: (m) =>
      `"@${String(m[1])}" is written twice in the same place. One "@${String(m[1])}" in each place is enough, and the clerk suggests removing the other one.`,
  },
  {
    test: /^Argument "@(\w+)\((\w+):\)" of type "([^"]+)" is required/,
    note: (m) =>
      `"@${String(m[1])}" needs a value for "${String(m[2])}", in parentheses after "@${String(m[1])}". The value is of type ${String(m[3])}: true, false, or a variable declared as ${String(m[3])}.`,
  },
  {
    test: /^Unknown argument "(\w+)" on directive "@(\w+)"/,
    note: (m) =>
      m[2] === "include" || m[2] === "skip"
        ? `"@${String(m[2])}" does not take "${String(m[1])}". The only argument that "@${String(m[2])}" takes is "if".`
        : `"@${String(m[2])}" does not take "${String(m[1])}".`,
  },
  {
    test: /^Variable "\$(\w+)" of type "([^"]+)" used in position expecting type "([^"]+)"/,
    note: (m) =>
      m[3] === `${String(m[2])}!`
        ? `The request declares "$${String(m[1])}" as ${String(m[2])}, without the !, so "$${String(m[1])}" may be left out. The place where the request uses "$${String(m[1])}" needs a value that may not be left out, of type ${String(m[3])}. The clerk suggests declaring "$${String(m[1])}" with the type that this place expects, ! included.`
        : `The request declares "$${String(m[1])}" as ${String(m[2])}, and the place where the request uses "$${String(m[1])}" expects ${String(m[3])}. The clerk suggests declaring "$${String(m[1])}" with the type that this place expects.`,
  },
  {
    test: /^Variable "\$(\w+)" has invalid value: Expected a value of non-null type "([^"]+)" to be provided/,
    note: (m) =>
      `The request declares "$${String(m[1])}" as ${String(m[2])}, and no value came with the request. The ! means that "$${String(m[1])}" may not be left out. You type its value in the variables panel, as JSON.`,
  },
  {
    test: /^Variable "\$(\w+)" has invalid value: Boolean cannot represent/,
    note: (m) =>
      `The value you typed for "$${String(m[1])}" in the variables panel is not true or false. In JSON, you write true and false without quotation marks.`,
  },
  {
    test: /^Boolean cannot represent a non boolean value/,
    note: () =>
      "This place takes true or false, written without quotation marks. The clerk suggests removing the quotation marks around the value.",
  },
  {
    test: /^Variable "\$(\w+)" is not defined/,
    note: (m) =>
      `"$${String(m[1])}" is used but never declared. You declare a variable, with its type, in parentheses after the operation's name. The glossary entry for a variable shows how.`,
  },
  {
    test: /^Variable "\$(\w+)" is never used/,
    note: (m) =>
      `"$${String(m[1])}" is declared, and nothing in the request uses it.`,
  },
  {
    test: /^Variable "\$(\w+)" has invalid value: Expected value of non-null type "([^"]+)" not to be null/,
    note: (m) =>
      `The request declares "$${String(m[1])}" as ${String(m[2])}, and the ! means that "$${String(m[1])}" may not be null. You type a value for it in the variables panel. A variable declared without the ! may be left out.`,
  },
  {
    test: /^Variable "\$(\w+)" of required type "[^"]+" was not provided/,
    note: (m) =>
      `The request declares "$${String(m[1])}", and no value came with the request. You type the value in the variables panel, as JSON.`,
  },
  {
    test: /^Variable "\$(\w+)" /,
    note: (m) =>
      `The value you gave for "$${String(m[1])}" is not of the type that the request declares for "$${String(m[1])}".`,
  },
  {
    test: /^Unknown fragment "(\w+)"/,
    note: (m) =>
      `The request spreads "${String(m[1])}", and there is no fragment of that name in the request.`,
  },
  {
    test: /^Fragment "(\w+)" is never used/,
    note: (m) =>
      `"${String(m[1])}" is defined and never spread. To use a fragment, you write three dots and the fragment's name in the place where you want its fields.`,
  },
  {
    test: /^Fragment "(\w+)" cannot be spread here as objects of type "(\w+)" can never be of type "(\w+)"/,
    note: (m) =>
      `The fragment "${String(m[1])}" is written for records of type ${String(m[3])}. The place where the request spreads it holds a record of type ${String(m[2])}.`,
  },
  {
    test: /^Cannot spread fragment "(\w+)" within itself/,
    note: (m) =>
      `The fragment "${String(m[1])}" spreads itself, either directly or through another fragment. The archive refuses this, because the request would never end. A fragment does not follow a chain of records for you. The query has to open each level of the chain that you want, and you can spread "${String(m[1])}" inside each level.`,
  },
  {
    test: /^Unknown type "(\w+)"/,
    note: (m) =>
      `The archive has no type called "${String(m[1])}" at your clearance. The documentation panel lists the types that exist.`,
  },
  {
    test: /^Expected value of non-null type "([^"]+)" not to be null/,
    note: (m) =>
      `This argument takes ${String(m[1])}. The ! means that the argument may not be null, so the archive needs a value for it.`,
  },
  { test: /^Expected value of type "[^"]+", found /, note: () => VALUE_KIND },
  {
    test: /^Enum "(\w+)" cannot represent non-enum value: \[/,
    note: (m) =>
      `This argument takes one ${String(m[1])} value, and you gave a list. The documentation panel shows which arguments take a list: their type is written in square brackets.`,
  },
  {
    test: /^Enum "(\w+)" cannot represent non-enum value: "/,
    note: (m) =>
      `This argument takes a value of ${String(m[1])}, which is an enum. An enum value is a word written without quotation marks. The clerk suggests removing the quotation marks around the value.`,
  },
  {
    test: /^Value "(\w+)" does not exist in "(\w+)" enum/,
    note: (m) =>
      `"${String(m[1])}" is not one of the values of ${String(m[2])}. The documentation panel lists every value of ${String(m[2])}, and you write a value exactly as the panel lists it, in capital letters.`,
  },
  {
    test: /^Float cannot represent non numeric value: "/,
    note: () =>
      "This argument takes a number, and a number is written without quotation marks. With quotation marks around it, the number is text. The clerk suggests removing the quotation marks around the value.",
  },
  { test: /cannot represent/, note: () => VALUE_KIND },
  {
    test: /^(\w+) (\S+) is classified above your clearance\.$/,
    note: (m) =>
      `${String(m[1])} ${String(m[2])} is classified above your clearance. An entry in this list may not be null, so the archive cannot leave an empty place where ${String(m[2])} would be. It gives null for the whole list instead, and the rest of the response is good. To read the entries after ${String(m[2])}, the clerk suggests starting the next page after it, with ${String(m[2])} as the cursor. The entries before ${String(m[2])} on this page did not come back either. To read them, ask again with the cursor you gave for this page, and a page size small enough to stop before ${String(m[2])}.`,
  },
  {
    test: /^The records clerk weighed this request at (\d+)\. The limit at your clearance is (\d+)\./,
    note: (m) =>
      `The request could return up to ${String(m[1])} records, and the clerk copies out no more than ${String(m[2])} in one request. Nothing was transmitted, and it costs nothing. A list counts for every record it could hold. Where a field takes the argument first, the list counts only for the page size you give, as in first: 10. Each record that you open inside a list counts once for every record in the list, so a field that the request leaves out makes the request lighter.`,
  },
  {
    test: /^(\w+)\.(\w+) has no entry "([^"]*)" to start after\./,
    note: (m) =>
      `The argument after takes the cursor of an entry in the list: the reference of the entry, such as the endCursor of the page before. No entry in ${String(m[1])}.${String(m[2])} has the cursor "${String(m[3])}". The field may not be null, so the record that holds it comes back as null too.`,
  },
  {
    test: /^A page cannot hold fewer than no entries/,
    note: () =>
      "The page size is the number of entries the page holds, so it is zero or more.",
  },
  {
    test: /is classified above your clearance\.$/,
    note: () =>
      "This one entry is withheld and comes back empty. Everything else in the response is good. The clerk suggests asking again after a promotion.",
  },
  {
    test: /^This request nests selections more than/,
    note: () =>
      "The clerk declines to follow a trail this long in one request. The clerk suggests opening fewer records inside one another.",
  },
  {
    test: /^The archive declines to copy out this many records/,
    note: () =>
      "The request would empty several filing cabinets. The clerk will answer if you ask about one record, or open fewer links from each record.",
  },
  {
    test: /^(?:Anonymous Subscription|Subscription "\w+") must select only one top level field/,
    note: () =>
      "A subscription keeps one standing watch, so it asks for exactly one field at its top level. To watch two ports, the clerk suggests writing two subscriptions, each with a name of its own, and transmitting each of them.",
  },
  {
    test: /^(?:Anonymous Subscription|Subscription "\w+") must not use `@skip` or `@include`/,
    note: () =>
      "The field at the top of a subscription is the watch itself, so it cannot be left out by a directive. A directive can still go on the fields inside the watch's braces.",
  },
  {
    test: /^(?:Anonymous Subscription|Subscription "\w+") must not select an introspection top level field/,
    note: () =>
      "A subscription keeps a watch and does not describe the archive. Introspection goes in a query of its own.",
  },
  {
    test: /^There can be only one operation named "(\w+)"/,
    note: (m) =>
      `Two operations in this request are called ${String(m[1])}. The clerk chooses an operation only by its name, so each operation in a request needs a name that no other operation in it has.`,
  },
  {
    test: /^This anonymous operation must be the only defined operation/,
    note: () =>
      "This request holds several operations, and one of them has no name. The clerk chooses an operation by its name, so each operation in a request that holds several needs a name of its own, written after the word query, mutation, or subscription.",
  },
  {
    test: /^Must provide operation name if query contains multiple operations/,
    note: () =>
      "This request holds several operations, and the clerk sends one at a time. The list beside the Transmit button chooses which operation to transmit.",
  },
  {
    test: /^Unknown operation named "(\w*)"/,
    note: (m) =>
      `The operation chosen beside the Transmit button, ${String(m[1])}, is no longer in the editor. The clerk suggests choosing again from the list.`,
  },
  {
    test: /^The archive keeps standing watches only during a case/,
    note: () =>
      "The training range answers queries and keeps no watches. A standing watch is kept during a case, where game hours pass.",
  },
  {
    test: /^A transmission carries one operation/,
    note: () =>
      "The clerk sends one request at a time. Everything you want can go inside the braces of a single request.",
  },
  {
    test: /^The archive answers queries|operation is not supported by the schema/,
    note: () => "You can read from this archive and do nothing else to it.",
  },
  {
    test: /^No journey book holds a journey "([^"]*)"/,
    note: (m) =>
      `The accounts office found no journey with the reference "${String(m[1])}", so it filed nothing for that claim. Each journey in a journey book has its reference beside it, and you give the reference exactly as the book writes it.`,
  },
  {
    test: /^The archive takes paperwork only during a case/,
    note: () =>
      "The training range answers queries and takes no paperwork. Mutations are filed during a case.",
  },
  {
    test: /^The request contains no operation/,
    note: () => "There is nothing on the form to send yet.",
  },
];

const FALLBACK = (error: ResultError) =>
  `The clerk returns the request with the archive's own note${near(error)}, and suggests checking the request against the documentation panel.`;

export function annotate(
  error: ResultError,
  aliasAvailable: boolean,
  blockStrings = false,
): string {
  for (const rule of RULES) {
    const match = rule.test.exec(error.message);
    if (match) return rule.note(match, error, aliasAvailable, blockStrings);
  }
  return FALLBACK(error);
}
