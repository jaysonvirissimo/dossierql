import {
  getNamedType,
  getNullableType,
  isAbstractType,
  isEnumType,
  isInputObjectType,
  isInterfaceType,
  isListType,
  isObjectType,
  isUnionType,
  print,
  type GraphQLAbstractType,
  type GraphQLArgument,
  type GraphQLEnumType,
  type GraphQLInputField,
  type GraphQLInputObjectType,
  type GraphQLInterfaceType,
  type GraphQLObjectType,
  type GraphQLSchema,
  type GraphQLUnionType,
} from "graphql";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { isUndocumented, schemaFor } from "../graphql/schema.ts";

/** The clearance from which the panel lists `@include` and `@skip` (SDD 3.7). */
const DIRECTIVES_FROM = 10;

type Entry =
  | GraphQLObjectType
  | GraphQLInterfaceType
  | GraphQLUnionType
  | GraphQLEnumType
  | GraphQLInputObjectType;

/** An argument as the entry shows it, with its default value if it has one. */
function argumentText(argument: GraphQLArgument | GraphQLInputField): string {
  const text = `${argument.name}: ${String(argument.type)}`;
  const value = argument.astNode?.defaultValue;
  return value ? `${text} = ${print(value)}` : text;
}

/**
 * An inline fragment for the first kind of an interface or a union, asking
 * for one field that only that kind has, as in `... on Telegram { text }`.
 */
function exampleFragment(
  schema: GraphQLSchema,
  type: GraphQLAbstractType,
): string {
  const [kind] = schema.getPossibleTypes(type);
  if (!kind) return "";
  const shared = new Set(
    isInterfaceType(type) ? Object.keys(type.getFields()) : [],
  );
  const own = Object.values(kind.getFields()).find(
    (field) =>
      !shared.has(field.name) &&
      !isObjectType(getNamedType(field.type)) &&
      !isAbstractType(getNamedType(field.type)),
  );
  return own ? `... on ${kind.name} { ${own.name} }` : "";
}

/** The kinds of record that an interface or a union stands for, as a phrase. */
function kindsOf(schema: GraphQLSchema, type: GraphQLAbstractType): string {
  const names = schema.getPossibleTypes(type).map((kind) => kind.name);
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} or ${names[names.length - 1] ?? ""}`;
}

/**
 * An argument that takes one value of an enum, written as a query writes it,
 * as in `kind: VESSEL`.
 */
function exampleValue(schema: GraphQLSchema, type: GraphQLEnumType): string {
  const [value] = type.getValues();
  if (!value) return "";
  for (const named of Object.values(schema.getTypeMap())) {
    if (!isObjectType(named) && !isInterfaceType(named)) continue;
    for (const field of Object.values(named.getFields())) {
      const argument = field.args.find((a) => getNullableType(a.type) === type);
      if (argument) return `${argument.name}: ${value.name}`;
    }
  }
  return value.name;
}

/** Whether an entry, or one of its fields or values, matches a search. */
function matches(type: Entry, search: string): boolean {
  if (type.name.toLowerCase().includes(search)) return true;
  const names = isEnumType(type)
    ? type.getValues().map((value) => value.name)
    : isUnionType(type)
      ? []
      : Object.keys(type.getFields());
  return names.some((name) => name.toLowerCase().includes(search));
}

/**
 * The archive as it describes itself at one clearance. Read from the schema,
 * so it always agrees with what a query may ask for.
 */
export function SchemaDocs({ clearance }: { clearance: number }) {
  const schema = schemaFor(clearance);
  const types = useMemo(() => {
    const query = schema.getQueryType();
    const mutation = schema.getMutationType();
    const subscription = schema.getSubscriptionType();
    const all = Object.values(schema.getTypeMap()).filter(
      (t): t is Entry =>
        (isObjectType(t) ||
          isInterfaceType(t) ||
          isUnionType(t) ||
          isEnumType(t) ||
          isInputObjectType(t)) &&
        !t.name.startsWith("__") &&
        t !== query &&
        t !== mutation &&
        t !== subscription &&
        !isUndocumented(t.name),
    );
    all.sort((a, b) => a.name.localeCompare(b.name));
    // The roots come first: Query, then Mutation from clearance 11, then
    // Subscription from clearance 13.
    return [query, mutation, subscription, ...all].filter(
      (t): t is Entry => !!t,
    );
  }, [schema]);
  const entries = useRef(new Map<string, HTMLDetailsElement>());
  // The entries the player reached by following a type, newest last, so
  // that each can lead back to the entry it was reached from.
  const [trail, setTrail] = useState<{ from: string; to: string }[]>([]);
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const documented = new Set(types.map((type) => type.name));
  const found = types.filter((type) => matches(type, query));

  /** Opens an entry, scrolls it into view and puts focus on its heading. */
  const show = (name: string) => {
    const entry = entries.current.get(name);
    if (!entry) return;
    entry.open = true;
    entry.scrollIntoView({ block: "start" });
    entry.querySelector<HTMLElement>("summary")?.focus({ preventScroll: true });
  };
  const follow = (from: string, to: string) => {
    setSearch("");
    setTrail((before) => [...before, { from, to }]);
    requestAnimationFrame(() => show(to));
  };
  const back = () => {
    const last = trail[trail.length - 1];
    if (!last) return;
    setTrail((before) => before.slice(0, -1));
    requestAnimationFrame(() => show(last.from));
  };

  /**
   * What a field returns, as the schema writes it, with the type as a button
   * that opens the entry for that type.
   */
  const returns = (from: string, text: string): ReactNode => {
    const name = /[A-Za-z_]\w*/.exec(text)?.[0] ?? "";
    if (!documented.has(name) || name === from) return text;
    const at = text.indexOf(name);
    return (
      <>
        {text.slice(0, at)}
        <button
          type="button"
          className="doc__type"
          title={`Open the entry for ${name}`}
          onClick={() => follow(from, name)}
        >
          {name}
        </button>
        {text.slice(at + name.length)}
      </>
    );
  };

  const seized = types.some(
    (type) =>
      (isObjectType(type) || isInterfaceType(type)) &&
      Object.keys(type.getFields()).some((field) =>
        isUndocumented(type.name, field),
      ),
  );
  // A deprecated field is still answered, and the panel leaves it out
  // (SDD 5.3).
  const retired = types.some(
    (type) =>
      (isObjectType(type) || isInterfaceType(type)) &&
      Object.values(type.getFields()).some((field) => field.deprecationReason),
  );
  return (
    <div className="tool">
      <p className="tool__lede">
        Everything the archive holds at clearance {clearance}. Reading the
        documentation costs no time.
      </p>
      <p className="tool__lede">
        Every query starts at the first entry below, <code>Query</code>. Write{" "}
        <code>query</code> and a pair of braces, and put one of its fields
        inside the braces. For example,{" "}
        <code>
          query {"{"} city(name: "Lisbon") {"{"} name {"}"} {"}"}
        </code>{" "}
        uses the field <code>city</code> from <code>Query</code>, and asks for
        that city&apos;s <code>name</code>.
      </p>
      <p className="tool__lede">
        How to read an entry. Each line is one field: the field, a colon, and
        what the field returns. For example, <code>capital: String</code> is a
        field called <code>capital</code> that returns text. <code>ID</code> is
        an identifier, such as a shipment's reference number. In a query you
        write an identifier in double quotes, as you write text.{" "}
        <code>[Country!]!</code> means a list of Country records. A field that
        returns a record needs braces after it, with the fields you want from
        that record inside the braces.
      </p>
      <p className="tool__lede">
        The Query entry shows <code>city(name: String!): City</code>. In your
        query, write{" "}
        <code>
          city(name: "Lisbon") {"{"} name {"}"}
        </code>{" "}
        to get Lisbon&apos;s name. In the entry, <code>String</code> inside the
        parentheses means that the value you give for <code>name</code> is text,
        which you write in double quotes. The <code>!</code> after{" "}
        <code>String</code> means that you must give that value. After the colon
        outside the parentheses, <code>City</code> tells you what kind of record
        comes back. When an entry shows a <code>!</code> after what comes back,
        as in <code>name: String!</code>, the archive always returns a value.
        Without one, the archive returns <code>null</code> when it has nothing
        to give.{" "}
        {clearance < 5 ? (
          <>
            You never type a <code>!</code> in a query.
          </>
        ) : (
          <>
            Before clearance 5 you never typed a <code>!</code>. Now you type
            one in one place only, which is where a query declares a variable.
            In <code>query Departures($city: String!)</code>, the variable{" "}
            <code>$city</code> fills the <code>name</code> argument of{" "}
            <code>city</code>. That argument is shown here as{" "}
            <code>name: String!</code>, so the declaration copies{" "}
            <code>String!</code> exactly, with its <code>!</code>.
          </>
        )}
      </p>
      {schema.getMutationType() && (
        <p className="tool__lede" data-testid="mutations">
          A request that files paperwork starts at the second entry,{" "}
          <code>Mutation</code>. Write <code>mutation</code> instead of{" "}
          <code>query</code>, and put one of its fields inside the braces. Each
          field files one form, its arguments fill in the form, and it returns a
          receipt, whose fields you ask for in braces. For example,{" "}
          <code>
            mutation {"{"} fileExpenseClaim(journey: "JRN-0398", amount: 12){" "}
            {"{"} status {"}"} {"}"}
          </code>{" "}
          files one expense claim and asks for its status.
        </p>
      )}
      {schema.getSubscriptionType() && (
        <p className="tool__lede" data-testid="subscriptions">
          A request that keeps a standing watch starts at the third entry,{" "}
          <code>Subscription</code>. Write <code>subscription</code> instead of{" "}
          <code>query</code>, and put exactly one of its fields inside the
          braces. The archive then sends a response for each event, as the hour
          of the event comes, and you ask for the fields of each event in
          braces. For example,{" "}
          <code>
            subscription {"{"} harbourWatch(port: "Lisbon") {"{"} note {"}"}{" "}
            {"}"}
          </code>{" "}
          keeps a watch on the port of Lisbon.
        </p>
      )}
      {retired && (
        <p className="tool__lede" data-testid="deprecated">
          The archive still answers some fields that it has retired in favour of
          others, and this documentation does not list them. The glossary entry
          for a deprecated field explains how to ask the archive for them.
        </p>
      )}
      {seized && (
        <p className="tool__lede" data-testid="undocumented">
          Not everything the archive holds at clearance {clearance} is in this
          documentation. Records seized from outside the agency&apos;s registry
          are in the archive, but nobody at the agency has written documentation
          for them, so they are not listed here. The archive can still describe
          them to you. The glossary entry for introspection explains how to ask.
        </p>
      )}
      <div className="doc__search">
        <label>
          <span className="label">Search the documentation</span>
          <input
            type="search"
            value={search}
            placeholder="A field or a type, such as currency"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {query !== "" && (
          <p role="status">
            {found.length === 0
              ? "No type has those letters in its name or in the name of one of its fields."
              : "Below are only the types that have those letters in their name or in the name of one of their fields. Clear the search to see every type again."}
          </p>
        )}
      </div>
      {types.map((type, index) => (
        <details
          key={type.name}
          className="doc"
          hidden={query !== "" && !found.includes(type)}
          {...(query !== "" && found.includes(type) ? { open: true } : {})}
          ref={(element) => {
            if (element) entries.current.set(type.name, element);
            else entries.current.delete(type.name);
            // Opened once, then left as the player sets it.
            if (element && index === 0 && !element.dataset.opened) {
              element.dataset.opened = "yes";
              element.open = true;
            }
          }}
        >
          <summary>
            <code>{type.name}</code>
            {index === 0 && <span> · where every query starts</span>}
            {type.description && <span> · {type.description}</span>}
            {isInterfaceType(type) && (
              <span>
                {" "}
                · An interface. Each record is a {kindsOf(schema, type)}, and
                has the fields below. Ask for a field that only one kind has
                inside an inline fragment for that kind, as in{" "}
                <code>{exampleFragment(schema, type)}</code>.
              </span>
            )}
            {isUnionType(type) && (
              <span>
                {" "}
                · A union. Each record is a {kindsOf(schema, type)}. A union
                lists no fields of its own, even where two kinds have a field of
                the same name. Ask for every field inside an inline fragment for
                one kind, as in <code>{exampleFragment(schema, type)}</code>.
              </span>
            )}
            {isEnumType(type) && (
              <span>
                {" "}
                · An enum. A field or an argument of this type holds one of the
                values below. When you give one as an argument, you write the
                value as it is listed, without quotation marks, as in{" "}
                <code>{exampleValue(schema, type)}</code>.
              </span>
            )}
            {isInputObjectType(type) && (
              <span>
                {" "}
                · An input object: a form that an argument takes. You write it
                in braces, and each box inside the braces as its name, a colon,
                and a value. A box with <code>!</code> must be filled.
                {type.isOneOf && (
                  <>
                    {" "}
                    Marked <code>@oneOf</code>: fill exactly one of its boxes,
                    and leave the other out.
                  </>
                )}
              </span>
            )}
            {isObjectType(type) && type.getInterfaces().length > 0 && (
              <span>
                {" "}
                · Has every field of{" "}
                {type
                  .getInterfaces()
                  .map((i) => i.name)
                  .join(" and ")}
                , and the fields after them.
              </span>
            )}
          </summary>
          {trail[trail.length - 1]?.to === type.name && (
            <button
              type="button"
              className="button button--small button--quiet doc__back"
              onClick={back}
            >
              Back to {trail[trail.length - 1]?.from}
            </button>
          )}
          {isEnumType(type) && (
            <dl className="doc__fields">
              {type.getValues().map((value) => (
                <div key={value.name} className="doc__field">
                  <dt>
                    <code>{value.name}</code>
                  </dt>
                  <dd>{value.description ?? ""}</dd>
                </div>
              ))}
            </dl>
          )}
          {isInputObjectType(type) && (
            <dl className="doc__fields">
              {Object.values(type.getFields()).map((box) => (
                <div key={box.name} className="doc__field">
                  <dt>
                    <code>{argumentText(box)}</code>
                  </dt>
                  <dd>
                    {box.description ?? ""}
                    {box.astNode?.defaultValue &&
                      ` When you leave this box out, the archive uses ${print(box.astNode.defaultValue)}, the value written after = above.`}
                    {isInputObjectType(getNamedType(box.type))
                      ? " Holds a form of its own, which you write in braces."
                      : ""}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {(isObjectType(type) || isInterfaceType(type)) && (
            <dl className="doc__fields">
              {Object.values(type.getFields())
                .filter(
                  (field) =>
                    !isUndocumented(type.name, field.name) &&
                    !field.deprecationReason,
                )
                .map((field) => (
                  <div
                    key={field.name}
                    className={
                      query !== "" && field.name.toLowerCase().includes(query)
                        ? "doc__field doc__field--match"
                        : "doc__field"
                    }
                  >
                    <dt>
                      <code>
                        {field.name}
                        {field.args.length > 0 &&
                          `(${field.args.map(argumentText).join(", ")})`}
                        : {returns(type.name, String(field.type))}
                      </code>
                    </dt>
                    <dd>
                      {field.description ?? ""}
                      {!isObjectType(getNamedType(field.type)) &&
                      !isAbstractType(getNamedType(field.type))
                        ? isListType(getNullableType(field.type))
                          ? " Holds a list of values, so this field takes no braces."
                          : " Holds a single value, so this field takes no braces."
                        : isListType(getNullableType(field.type))
                          ? ` Returns a list of ${String(getNamedType(field.type))} records, so this field needs braces after it. The fields inside the braces come back once for each record in the list.`
                          : ` Returns one ${String(getNamedType(field.type))} record, so this field needs braces after it.`}
                    </dd>
                  </div>
                ))}
            </dl>
          )}
        </details>
      ))}
      {clearance >= DIRECTIVES_FROM && (
        <details className="doc" data-testid="directives">
          <summary>
            <code>Directives</code>
            <span>
              {" "}
              · Words written after <code>@</code> that leave part of a request
              out. You write a directive after a field, after a fragment spread,
              or after the three dots of an inline fragment. A field that a
              directive leaves out does not come back, and the records clerk
              does not count it in the request&apos;s weight.
            </span>
          </summary>
          <dl className="doc__fields">
            <div className="doc__field">
              <dt>
                <code>@include(if: Boolean!)</code>
              </dt>
              <dd>
                Sends the field only when <code>if</code> is <code>true</code>,
                as in{" "}
                <code>
                  minuteSheet @include(if: $detail) {"{"} remark {"}"}
                </code>
                . When <code>if</code> is <code>false</code>, the field is left
                out. The type of <code>if</code> is <code>Boolean!</code>, so a
                variable that you write there is declared as{" "}
                <code>Boolean!</code>, with the <code>!</code>.
              </dd>
            </div>
            <div className="doc__field">
              <dt>
                <code>@skip(if: Boolean!)</code>
              </dt>
              <dd>
                Leaves the field out when <code>if</code> is <code>true</code>,
                and sends it when <code>if</code> is <code>false</code>. It is
                the opposite of <code>@include</code>.
              </dd>
            </div>
          </dl>
        </details>
      )}
    </div>
  );
}
