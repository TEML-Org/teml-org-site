---
weight: 200
title: "Specification (v-alpha-003)"
---

# TEML Specification

> Copied from [`spec/teml-alpha-003.md`](https://github.com/TEML-Org/Teml-spec/blob/main/spec/teml-alpha-003.md) in the Teml-spec repository. Edit it there, then run `scripts/sync-from-spec.py`.

**Version:** `teml.org/v-alpha-003` (draft)
**Status:** Working draft. Anything here may change before the first stable version.
**Machine-readable schema:** [`schema/teml-alpha-003.schema.json`](/schema/teml-alpha-003.schema.json)
**Website:** <https://teml.org>
**Previous version:** [`teml.org/v-alpha-002`](https://github.com/TEML-Org/Teml-spec/blob/main/spec/teml-alpha-002.md). See [Changes from v-alpha-002](#changes-from-v-alpha-002) at the end.

---

## 1. Introduction

TEML is a textual language for documenting an [Event Model](https://eventmodeling.org). It is based on YAML, so it is fast to write and simple to read.

Graphical Event Modeling tools work well for sharing a model visually. However, they take time to build and maintain, and they can be hard to use for people with disabilities. TEML provides a plain-text alternative that offers:

- better accessibility for people with hand limitations and for screen-reader users;
- faster input, because everything is typed text;
- plain-text files that work with version control such as Git;
- a standard format that tools can read to produce documents and code, and that tools can write when documenting existing code.

### 1.1 Two ways to write TEML

TEML is designed for two styles of use (§2):

1. **Sketch.** A pseudo-code style for quickly getting ideas out of your head and into a text editor. You include only as much detail as your team needs.
2. **Compliant.** A refined, fully specified version that can be fed into processors for code generation, validation and rendering.

The same constructs are used in both styles. A compliant document is a sketch with every detail filled in.

### 1.2 Conventions

The keywords **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT** and **MAY** are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

A **processor** is any tool that reads TEML: a validator, renderer, code generator, and so on.

---

## 2. Sketch and compliant documents

A document that contains an `apiVersion` (§4.1) is a **compliant** document. A document without one is a **sketch**.

| | Sketch | Compliant |
|---|---|---|
| Header (`apiVersion`, `metadata`) | optional | required |
| Property types | optional; properties can be listed by name only | required |
| Change slice `events` | optional | required |
| References | should resolve | **MUST** resolve |
| Processor problems | reported as **warnings** | reported as **errors** |

Processors **SHOULD** accept sketches and do what they can with them, such as rendering whatever is present.

A sketch, which is still valid YAML:

```yaml
aggs:
  - UserAgg: [id, firstName, lastName, age]

views:
  - UserView: [id, firstName, lastName, age]

slices:
  - AddUser:
      events: [AddedUser]
      views: [UserView]

  - RenameUser:
      events:
        - RenamedUser: [id, firstName, lastName]
      views:
        - UserView: [firstName, lastName]
```

> **Note.** A sketch MUST still be valid YAML. Writing `UserAgg: id` and continuing on the next lines with `firstName`, `lastName` produces a single string (`"id firstName lastName"`), not a list. Use a flow list such as `[id, firstName, lastName]`, or a block list with `- id` on each line.

---

## 3. Files

- A TEML document **MUST** be a single YAML document, encoded as UTF-8.
- The file extension **SHOULD** be `.teml.yaml`, which keeps YAML editor support working.
- A model **MAY** be split across several files (§3.2).

Compliant documents **MAY** start with this comment, which lets YAML-aware editors provide autocomplete and validation:

```yaml
# yaml-language-server: $schema=https://teml.org/schema/teml-alpha-003.schema.json
```

### 3.1 Extensions

Any mapping except a property map **MAY** contain keys that start with `x-`, for example `x-color: orange`. Processors **MUST** ignore extension keys they do not understand.

In compliant documents, every other key that this spec does not define is an error (E10). A property map (§6.1) is different: its keys are property names, which it defines itself. So a property map takes no extension keys, and a key in it that is not a valid property name, such as `x-color`, is an error (E10).

### 3.2 Parts (`include`)

A large model is easier to read and review in several files. The model's **root** file lists the other files, its **parts**, in `include`:

```yaml
apiVersion: teml.org/v-alpha-003
metadata:
  name: Hotel
include:
  - booking.teml.yaml
  - housekeeping.teml.yaml
```

- Each item is a path relative to the root file's folder, using `/` between folders. It **MUST NOT** be absolute, be a URL, or contain a `..` segment.
- A part **MAY** contain any of the sections in §4, and extension keys (§3.1). It **MUST NOT** contain `apiVersion`, `metadata` or `include`: only the root includes.
- The model is the root merged with its parts. Each section is the root's items followed by each part's items, in `include` order. So the timeline (§12) is the root's slices, then each part's slices in turn.
- Names are unique across the whole model, and a reference in any file resolves against the whole model (§5).
- The root decides whether the model is a sketch or compliant (§2), for every part.
- Processors **SHOULD** report each problem with the file it is in.

Read on its own, a part has no `apiVersion`, so it is a sketch: a processor can still draw it, and warns about the names it cannot resolve.

[`Examples/hotel-split/`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/hotel-split/) is the hotel example split into a root and three parts, one per chapter of the timeline.

---

## 4. Document structure

```yaml
apiVersion: teml.org/v-alpha-003
metadata:
  name: sample
include:     []    # other files of the model                §3.2

types:       []    # reusable property shapes and enums      §6.4
actors:      []    # people and roles who use the system     §10.1
screens:     []    # user interfaces                         §10.2
systems:     []    # external systems that call our API      §11
automations: []    # processes that run without a person     §9
aggs:        []    # aggregates                              §7
views:       []    # read models                             §8
slices:      []    # the timeline, in order                  §12
```

Each section is optional, but a model without `slices` describes nothing. Sections **MAY** appear in any order.

### 4.1 `apiVersion`

The version of the TEML specification the document follows. It is a string of the form `teml.org/<version>`. For this version it **MUST** be:

```yaml
apiVersion: teml.org/v-alpha-003
```

### 4.2 `metadata`

| Key | Type | Required | Description |
|---|---|---|---|
| `name` | string | yes | Name of the model. |
| `description` | string | no | |
| `version` | string | no | Version of *the model* (not of TEML). |

### 4.3 Named lists

`types`, `actors`, `screens`, `systems`, `automations`, `aggs`, `views` and `slices` are all **named lists**: lists whose items are single-key mappings from a **name** to a **body**.

```yaml
views:
  - UserView:
      id: g
      firstName: s
```

- Names **MUST** match `^[A-Za-z][A-Za-z0-9_]*$` and **MUST** be unique within their list.
- List order is meaningful for `slices`, which run left to right on the timeline (§12). For the other lists, order only affects presentation.

---

## 5. References

Wherever one element refers to another, it uses the other element's **name** as a plain string:

```yaml
aggs:
  - UserAgg:
      id: g
slices:
  - AddUser:
      agg: UserAgg
```

The key holding a reference says what kind of element it names: `agg` names an aggregate, `screen` a screen, and so on. Names only need to be unique within their own list.

In a compliant document, every reference **MUST** resolve to an element defined in the model: the document, or one of its parts (§3.2). In a sketch, references **MAY** name elements that are not defined; processors **SHOULD** warn about them and treat them as free text.

TEML does not use YAML anchors (`&`), aliases (`*`) or merge keys (`<<`). A reference that is not a string is an error.

---

## 6. Properties and types

Aggregates, views, commands and events describe their data with **props**.

### 6.1 Property maps

In a compliant document, props are a mapping from property name to a **property spec**:

```yaml
id: g                  # type
middleName: s?         # optional
roles: s[]             # list
address: Address       # named type (§6.4)
phones: Phone[]        # list of a named type
name:                  # nested object
  first: s
  last: s
```

A **property spec** is one of:

| YAML form | Meaning |
|---|---|
| **string** | A type expression (§6.2). |
| **mapping** | A nested object; the mapping is itself a property map. |

For a list of objects, define the object as a named type (§6.4) and use `TypeName[]`.

Property names **MUST** match `^[A-Za-z_][A-Za-z0-9_]*$` and **SHOULD** be camelCase.

### 6.2 Type expressions

```
type-expr       ::= base-type list-suffix* optional-suffix?
base-type       ::= primitive | TypeName
list-suffix     ::= "[]"
optional-suffix ::= "?"
```

- `T[]` is a list of `T`.
- `T?` marks the property as optional. The `?` comes last, so `s[]?` is an optional list of strings.

### 6.3 Primitive types

| Type | Meaning |
|---|---|
| `g` | Globally unique identifier |
| `s` | Text |
| `int` | Whole number |
| `dec` | Exact decimal (money, quantities) |
| `bool` | `true` / `false` |
| `date` | Calendar date (ISO 8601) |
| `dt` | Date and time with time zone (ISO 8601) |
| `any` | Unspecified |

None of these names may be used as a `types` name.

### 6.4 Named types (`types`)

`types` is a named list of reusable shapes. A body is either a property map (an object type) or a mapping with an `enum` list:

```yaml
types:
  - Address:
      street: s
      city: s
  - UserStatus:
      enum: [Active, Suspended]
```

A body that has an `enum` key **MUST NOT** have any other keys.

### 6.5 Props in sketches

In a sketch, props **MAY** be a **list of property names** without types:

```yaml
UserAgg: [id, firstName, lastName]
```

A compliant document **MUST** use a property map.

---

## 7. Aggregates (`aggs`)

Aggregates are the parts of the system that handle commands and enforce business rules. Their events form the streams at the bottom of the board.

`aggs` is a named list (§4.3). Each body is the aggregate's props (§6):

```yaml
aggs:
  - UserAgg:
      id: g
      firstName: s
      lastName: s
      age: int
```

---

## 8. Views (`views`)

Views are read models: projections of event data used for querying or presentation.

`views` is a named list (§4.3). Each body is the view's props:

```yaml
views:
  - UserView:
      id: g
      firstName: s
      lastName: s
      age: int
```

Change slices declare which views their events update (§12.4). View slices declare where a view is read (§12.6).

---

## 9. Automations (`automations`)

An **automation** is a process that runs without a person involved, such as a policy, saga, scheduled job or integration. Event Modeling draws it as a ⚙ processor.

An automation works from a view, its **to-do list**, and issues commands. A view slice records that the automation reads the view (§12.6), and each change slice it issues a command in names it as the trigger (§12.5).

```yaml
automations:
  - WelcomeEmailer:
      description: Sends a welcome email to each newly added user.
      schedule: every minute
```

| Key | Type | Description |
|---|---|---|
| `description` | string | |
| `schedule` | string | When it runs, if time-based. Free text or a cron expression. |

---

## 10. Actors and screens

People reach the system through screens. In Event Modeling, each actor gets a swimlane across the top of the board, and that actor's screens sit in it. External systems (§11) are the machine counterpart: they reach the system through its API.

### 10.1 Actors (`actors`)

`actors` is a named list (§4.3) of the people and roles who use the system. The body is optional.

```yaml
actors:
  - Guest:
      description: Someone booking or staying at the hotel.
  - FrontDesk:
```

| Key | Type | Description |
|---|---|---|
| `description` | string | |

### 10.2 Screens (`screens`)

`screens` is a named list of user interfaces: pages, forms, dialogs, or anything a person looks at or acts on.

```yaml
screens:
  - RoomSearch:
      actor: Guest
      wireframe: https://figma.com/file/abc
```

| Key | Type | Description |
|---|---|---|
| `actor` | Actor name | Who uses the screen. |
| `description` | string | |
| `wireframe` | string | URL or relative path of a mockup or image of the screen. |

A relative `wireframe` path is relative to the file it is written in, which for a part (§3.2) is the part's own file.

A screen is used in two places:
- as the **trigger** of a slice, where a person issues the command from it (§12.5);
- as a **reader** of a view slice, where it displays the view (§12.6).

A screen often looks different in each slice that uses it: one slice opens a dialog on it, another shows a list. Each of those slices **MAY** give its own `wireframe` where it names the screen (§12.5, §12.6). The screen's `wireframe` is shown for slices that don't.

---

## 11. External systems (`systems`)

An **external system** is software outside the model, such as a payment provider, a shipping carrier or a partner's service.

An external system cannot put events into our model. Events are facts recorded by *our* system. Instead, the external system **calls our API**, for example with a webhook callback, and that call issues one of our commands. The command produces our own events, which update views like any other events. Event Modeling calls this a **translation**: the outside world's information is translated into our commands and events.

`systems` is a named list (§4.3) of the external systems that call the model:

```yaml
systems:
  - PaymentProvider:
      description: Card payments. Calls POST /webhooks/payments when a charge succeeds.
```

| Key | Type | Description |
|---|---|---|
| `description` | string | What the system is, and how it calls us (for example, which webhook). |

A change slice whose command is issued by an external system names that system as its trigger (§12.5):

```yaml
- ConfirmPayment:
    trigger: { system: PaymentProvider }    # the provider's webhook calls our API
    command:
      ConfirmPayment: { orderId: g, amount: dec, providerReference: s }
    events:
      - PaymentConfirmed: { orderId: g, amount: dec }
```

On a board, each external system gets a swimlane at the top, next to the actors, because it plays the same role: it starts a command from outside the model.

---

## 12. Slices (`slices`)

`slices` is a named list (§4.3). **List order is timeline order** (left to right on the board). There are two kinds of slice:

- A **change slice** changes the system. Something triggers a **command**, the command results in one or more **events**, and those events update **views**. A change slice is identified by having `events`.
- A **view slice** reads the system. It names one **view** and the screens or automations that read it (§12.6). It is identified by having `view`.

A slice **MUST** be exactly one of these kinds.

```yaml
slices:
  - AddUser:              # change slice
      agg: UserAgg
      events:
        - AddedUser:
            id: g
            firstName: s
            lastName: s
      views: [UserView]

  - ShowUsers:            # view slice
      view: UserView
      readBy:
        - screen: UserList
```

### 12.1 Change slice keys

| Key | Type | Description |
|---|---|---|
| `agg` | Aggregate name | The aggregate affected by the slice. |
| `trigger` | Trigger, or a list of Triggers | §12.5. What issues the command. |
| `command` | Command | §12.2. Optional; inferred from the slice name when omitted. |
| `events` | list of Event | §12.3. **Required** in compliant documents. |
| `views` | list of View update | §12.4. Views updated by the slice's events. |
| `meta` | mapping | Information the team keeps on the slice (§12.7). |
| `status` | string | Free-form state of the slice. Recommended values are `Planned`, `InDev`, `Completed` and `Declined`, but any text is allowed. `Declined` means the team decided not to build the slice; its `description` **SHOULD** say why (W5). |
| `existing` | boolean | `true` when the slice is already built. Omitted or `false`, the slice is new. |
| `userStory` | string | The user story behind the slice: who wants the work and why. Tools show it when the slice is selected. |
| `description` | string | |
| `specs` | list of Spec | §13. |

`existing` and `status` are independent. A model of changes to a running system marks the slices already built as `existing`; `status` says what work is left on each. An existing slice that needs changes, such as a new field, is `Planned` like a new slice, and its `description` **SHOULD** say what changes. Such a change is usually less work than building the slice.

```yaml
- LendBook:
    existing: true          # already built
    status: Planned         # but needs work
    description: Add the due date, 21 days after the loan.
```

`userStory` says what the slice is for, in the team's words. TEML gives it no format; the usual one is "As a …, I want …, so that …". Use `description` for notes on the work and `meta` for short facts such as the story number.

```yaml
- LendBook:
    userStory: >
      As a librarian, I want to lend a book to a member,
      so that I know who has it and when it is due back.
    meta:
      Story: LIB-42
```

### 12.2 Command

A command is the request to do something. Its name **SHOULD** be imperative, for example `AddUser` or `DoSomething`.

| Form | Meaning |
|---|---|
| omitted | The command is inferred. Its name is the slice name, and its props are unspecified. |
| string | The command's name; props unspecified. |
| single-key mapping | The command's name, mapped to its props (§6), written like an event (§12.3). |

```yaml
command:
  AddUser:
    id: g
    firstName: s
```

The name is usually the slice name. It can differ, for example when an automation's slice `SendBookingConfirmation` issues `SendConfirmationEmail`.

### 12.3 Events

An event is the fact that results from the command. It is the critical piece of information that a model captures. Its name **MUST** be in the past tense and **SHOULD** be declarative, for example `AddedUser` or `ItWasDone`.

`events` is a named list (§4.3) of the events the command produces. Most slices have one. Each item is either:

- a **string**: the event's name, with props unspecified (sketch); or
- a **single-key mapping** from the event's name to its props (§6).

```yaml
events:
  - PaymentReceived:
      bookingId: g
      amount: dec
  - BookingConfirmed:
      bookingId: g
```

In a compliant document, every event **MUST** have a property map.

An event is defined by the slice that produces it, and an event name **MUST** be unique across all slices.

### 12.4 View updates

Each item of a change slice's `views` list is one of:

| Form | Example | Meaning |
|---|---|---|
| name | `- UserView` | This slice updates `UserView`; which properties is not specified. |
| name with properties | `- UserView: [firstName, age]` | This slice updates `UserView`, touching the listed properties. |

Each listed property **MUST** be a property of the view. "Touched" covers both properties the event sets and properties used to find the view record, such as `id`.

### 12.5 Trigger

`trigger` records what issues the command. It is a mapping with exactly one of these keys:

| Form | Meaning |
|---|---|
| `trigger: { screen: AddUserForm }` | A person issues the command from the screen (§10.2). |
| `trigger: { automation: WelcomeEmailer }` | The automation issues the command (§9). |
| `trigger: { system: PaymentProvider }` | An external system issues the command by calling our API, for example a webhook callback (§11). |

When `trigger` is omitted, the trigger is unspecified.

A `screen` trigger **MAY** also give a `wireframe`: an image of the screen as it looks when the person issues this command, such as the screen with this command's dialog open. It is written like a screen's `wireframe` (§10.2), and for this slice it is shown instead of the screen's.

```yaml
- CheckIn:
    trigger: { screen: FrontDeskConsole, wireframe: wireframes/check-in.svg }
```

A `wireframe` **MUST NOT** be given with `automation` or `system`.

When the same command is issued from more than one place, `trigger` is a **list** of triggers instead, each written as above. For example, patients book online and the front desk books for patients who phone:

```yaml
- BookAppointment:
    trigger:
      - screen: BookingPage
        wireframe: wireframes/book-confirm.svg
      - screen: FrontDeskConsole
```

- A list **MUST** have at least two triggers. A single trigger is written as a mapping, not as a list of one.
- A list **MUST NOT** name the same screen or system twice.
- An `automation` trigger **MUST** be the slice's only trigger, because the slice's specs then describe what that automation does (§13).

A list does not mean the triggers act together: each one issues the command on its own.

### 12.6 View slices

A view slice shows where a view is read: a screen that displays it, or an automation that works from it as a to-do list. The events that build the view are already recorded by the change slices that update it (§12.4), so a view slice does not repeat them.

```yaml
- BrowseRooms:
    view: RoomAvailability
    readBy:
      - screen: RoomSearch
    specs:
      - name: shows a booked night as taken
        given:
          - RoomAdded: { roomNumber: "101" }
          - RoomBooked: { roomNumber: "101", checkIn: 2026-11-02, checkOut: 2026-11-03 }
        then:
          - RoomAvailability: { rooms: [ { roomNumber: "101", bookedNights: [2026-11-02] } ] }
```

| Key | Type | Description |
|---|---|---|
| `view` | View name | **Required.** The view being read. |
| `readBy` | list of Reader | Who reads the view. Each item is a mapping with exactly one of `screen: <Screen>` or `automation: <Automation>`. A `screen` reader **MAY** also give a `wireframe`, as a trigger can (§12.5): the screen as it shows this view. |
| `meta` | mapping | As for change slices (§12.7). |
| `status` | string | As for change slices (§12.1). |
| `existing` | boolean | As for change slices (§12.1). |
| `userStory` | string | As for change slices (§12.1). |
| `description` | string | |
| `specs` | list of Spec | §13. |

A view slice **MUST NOT** contain the change-slice keys `agg`, `trigger`, `command`, `events` or `views`.

A view **MAY** appear in more than one view slice, for example when it is shown at different points on the timeline.

```yaml
- ShowArrivals:
    view: Arrivals
    readBy:
      - screen: FrontDeskConsole
        wireframe: wireframes/arrivals.svg    # the console showing today's arrivals
```

On a board, a view slice's readers are drawn to the **right** of its view, because the view must exist before anything can read it (Appendix C).

---

### 12.7 Slice metadata (`meta`)

`meta` holds whatever the team wants to keep on a slice, such as a story number, a link to the story, effort points, a developer or a due date. Tools show it at the top of the slice, in the order written.

```yaml
- LendBook:
    meta:
      Story: LIB-42
      Link: https://jira.example.com/browse/LIB-42
      Points: 3
      Developer: Ana Ruiz
      Due: "2026-11-14"
```

- Keys are free text. Values **MUST** be text, numbers or `true`/`false`, not lists or mappings.
- Quote a date, as in `"2026-11-14"`, so that every YAML reader keeps it as text.
- A value that starts with `http://` or `https://` is a link, which tools **SHOULD** make clickable.
- TEML gives no key a meaning. A team that wants its tools to read a key, such as `Points`, agrees on the name itself.

## 13. Specifications (Given / When / Then)

A slice **MAY** include `specs`, a list of scenarios written in Event Modeling's Given/When/Then form.

| Key | Type | Description |
|---|---|---|
| `name` | string | **Required.** What the scenario shows. |
| `given` | list of Instance | Events that have already happened. |
| `when` | Instance | The command under test. Change slices only. |
| `then` | list of Instance | **Required.** The expected outcome; see the table below. |

An **Instance** is a single-key mapping from an event, command or view name to example values. The values **MAY** be partial; only the properties that matter for the scenario need to appear.

What `then` holds depends on the slice:

| Slice | `when` | `then` |
|---|---|---|
| Change slice, triggered by screens or external systems, or unspecified | the command | the events produced, **or** a single `error: <Name>` |
| Change slice, triggered by an automation | omitted | the commands the automation issues (an empty list means it does nothing) |
| View slice | omitted | exactly one instance of the slice's view, showing its state after the `given` events |

```yaml
specs:
  - name: adds a new user
    when:
      AddUser: { id: u-1, firstName: Ada, lastName: Lovelace }
    then:
      - AddedUser: { id: u-1, firstName: Ada, lastName: Lovelace }
  - name: rejects a duplicate id
    given:
      - AddedUser: { id: u-1 }
    when:
      AddUser: { id: u-1 }
    then:
      - error: UserAlreadyExists
```

---

## 14. Validation

These rules apply to compliant documents. For sketches, processors **SHOULD** report the same problems as warnings.

The conformance suite in [`conformance/`](https://github.com/TEML-Org/Teml-spec/blob/main/conformance/) has at least one document for each rule, with the problems a processor must report for it.

**Errors**

- E1 `apiVersion` is missing or not supported, or `metadata.name` is missing.
- E2 A name is duplicated within a named list, or an event name is used by more than one slice. This applies across all of a model's files (§3.2).
- E3 A reference does not resolve to a defined element of the expected kind (§5).
- E4 A property is untyped, or a type expression names an unknown type.
- E5 A slice is neither a change slice nor a view slice, or mixes keys of both kinds (§12).
- E6 A view update lists a property the view does not have.
- E7 A spec instance names an unknown command, event or view, or a property it does not define; or its `when`/`then` does not fit the slice (§13).
- E8 An `include` path is not allowed, or names a file that cannot be read or is listed twice; or a part contains `apiVersion`, `metadata` or `include` (§3.2).
- E9 A value has the wrong shape, such as a section that isn't a list (§4), `existing` that isn't `true` or `false` (§12.1), a `meta` value that is a list or a mapping (§12.7), a `wireframe` on a trigger or reader that isn't a screen (§12.5, §12.6), or a list of triggers that has fewer than two, names one twice, or includes an `automation` (§12.5).
- E10 A mapping has a key that this spec does not define and that is not an extension key; or a property map has a key that is not a valid property name (§3.1).

**Warnings**

- W1 A view is not updated by any slice.
- W2 An actor, screen, system, automation or aggregate is defined but never referenced.
- W3 A view is updated but never read by a view slice.
- W4 An automation issues commands but does not read any view.
- W5 A slice's `status` is `Declined` but it has no `description` saying why.

---

## 15. Versioning

`apiVersion` identifies the spec version as `teml.org/<version>`. TEML goes through three stages:

| Stage | Numbered | Breaking changes | A published version changes |
|---|---|---|---|
| Alpha | `v-alpha-001`, `v-alpha-002`, … | Any version may make them. | Yes. Accepted changes amend the current alpha version. |
| Beta | `v-beta-001`, `v-beta-002`, … | Rare, and only in a new version, with migration steps. | Only for corrections (below). |
| Stable | `v001`, `v002`, … | None. A newer version **SHOULD** only add optional features. | Only for corrections (below). |

A **breaking change** is one that makes a valid document invalid, or changes what a valid document means. A new warning (§14) is not a breaking change. A new error is a breaking change, unless it applies only to syntax added in the same version.

A **correction** fixes a typo, unclear wording, a broken link or an example that contradicts the spec. It does not change which documents are valid or what they mean. A published beta or stable version receives corrections only; every other change goes into the next version.

**Beta.** The first beta version is feature-complete for the first stable version. Every feature planned for `v001` is either in it, or listed in Appendix B as one that can be added later without breaking documents. Then:

- A new beta version **MAY** add features.
- A new beta version **MAY** make a breaking change only when the need cannot be met by adding something. Its "Changes from" section **MUST** give the migration steps, and they **SHOULD** be simple enough for a tool to apply.
- When a beta version has been published for three months without any breaking change being accepted, it is republished as `v001`. Apart from `apiVersion`, nothing in it changes.

**Error and warning codes.** From the first beta version on, the codes in §14 keep their meaning. A rule's wording **MAY** be clarified, but a code is never reused for a different problem. A new rule takes the next free number. A rule that is removed keeps its code, marked as retired.

**Processors.**

- Processors **MUST** reject an `apiVersion` they do not recognise.
- A processor **MAY** support more than one version. When it rejects a document because of its version, it **SHOULD** say which versions it supports.

---

## Appendix A. Examples

- [`Examples/user-sketch.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/user-sketch.teml.yaml): a sketch.
- [`Examples/user-compliant.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/user-compliant.teml.yaml): the user example as a compliant document.
- [`Examples/hotel.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/hotel.teml.yaml): the classic Event Modeling hotel example, using actors, screens, view slices, automations, and an external payment provider that calls our API.
- [`Examples/returns.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/returns.teml.yaml): returns for an online store, added to a store whose ordering is already built. Two external systems call our API, automations work from to-do views, and one command has two possible events.
- [`Examples/clinic.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/clinic.teml.yaml): appointments at a clinic. Three actors with their own screens, a view read by two actors, a screen with a different wireframe in each slice, a command issued from two screens, an SMS gateway that calls our API, and scheduled automations.
- [`Examples/hotel-split/`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/hotel-split/): the same model split across a root file and three parts (§3.2).
- [`Examples/features/existing-slices.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/features/existing-slices.teml.yaml): changes to a running system, with existing and new slices (§12.1).
- [`Examples/features/several-triggers.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/features/several-triggers.teml.yaml): one command issued from two screens and an external system (§12.5).
- [`Examples/features/wireframes.teml.yaml`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/features/wireframes.teml.yaml): one screen with a different wireframe in each slice (§10.2, §12.5, §12.6).

## Appendix B. Open questions

The open questions are in three groups, so that the first beta version (§15) can be complete without answering all of them:

- **Before beta** (§B.1): answering one later could break documents, so it is answered before `v-beta-001`.
- **Can be added later** (§B.2): it can be answered in any version without breaking documents. A key that this spec does not define is an error today (§3.1), so a new key or form only makes invalid documents valid. Each item says what must stay true for that.
- **Not planned** (§B.3): considered and set aside, with the reason.

### B.1 Before beta

None. The questions that had to be answered before beta were answered on 2026-11-29: the shape of chapters (§B.2) and the values of `status` (§B.3).

### B.2 Can be added later

- **Chapters.** Grouping slices into named chapters on the timeline. The shape is decided, so that chapters can be added later without moving any slice:
    - `slices` stays one flat list in timeline order. Chapters refer to slices; they never hold them.
    - Each slice is in exactly one chapter. A chapter names only the slice it starts at, and runs until the next chapter starts.
    - Slices before the first chapter's `from` slice form an unnamed opening chapter.

    ```yaml
    chapters:
      - SettingUp: { from: RegisterGuest }
      - Booking:   { from: BrowseRooms }
      - Stay:      { from: CheckIn }
    ```

    So a slice cannot be in two chapters, and a chapter cannot have gaps. A step that happens again later in the story is written again: a view **MAY** be read in more than one view slice (§12.6). Until chapters are added, a team can put each chapter in its own part (§3.2), as [`Examples/hotel-split/`](https://github.com/TEML-Org/Teml-spec/blob/main/Examples/hotel-split/) does.
- **More from parts** (§3.2):
    - parts that include other parts;
    - `include` paths outside the root's folder, or URLs;
    - a schema for parts, so editors can check them on their own;
    - a way to place a part's slices other than after the root's.

    Each one only allows something §3.2 forbids today. The order stays the root's slices followed by each part's slices in turn; any way to place them differently is something a part opts into.
- **Nested properties in view updates.** `- RoomAvailability: [rooms]` cannot say which properties *inside* `rooms` a slice touches. A dotted name such as `rooms.bookedNights` is one option. A property name cannot contain `.` (§6.1), so a dotted name is invalid today and can be given a meaning later.
- **Repeated props.** A command's props often repeat its event's props. A shorthand could cut the duplication. Any shorthand must be new syntax: a command written as a bare name (§12.2) keeps meaning "props unspecified". Weigh any proposal against "one way to write each thing" (CONTRIBUTING.md).
- **API endpoints.** Should `trigger: { system: … }` be able to name the endpoint the system calls (for example `POST /webhooks/payments`), the way a screen names its wireframe? This would be an optional key next to `system`. It was added once and taken out again (§12.8 in an earlier draft of this version).
- **Systems reading views.** Should `readBy` accept `system:` for an external system that queries one of our views through the API? This would be a new reader key, next to `screen` and `automation` (§12.6).
- **Checking wireframe files.** A warning for a relative `wireframe` path that names a missing file. It is left to tools for now, because a model is often checked without its images. A new warning does not make any document invalid (§15).

### B.3 Not planned

- **A fixed set of `status` values.** `status` stays free text, with recommended values (§12.1). Limiting it to a fixed set would turn every other value into an error. W5 is the only rule that depends on a `status` value. Decided on 2026-11-29.
- **Command errors.** Declaring the errors a command can produce, so that `error:` names in specs can be checked. Decided on 2026-10-06 to leave this out to keep the spec small: `error:` names stay free text, and the specs that use them already list how a command can fail. If it is ever added, declaring a command's errors must be optional, so that today's specs stay valid.

## Appendix C. Drawing a board (informative)

This appendix describes how tools are expected to draw a TEML model as an Event Modeling board. It is informative: it does not affect whether a document is valid.

### C.1 Information flows left to right

The board is a timeline. **Anything that uses an element is drawn to its right**, never to its left, and never directly above it in the same column. In particular:

- In a view slice, the screens and automations that read the view are drawn to the **right** of the read model. On the timeline, a read model must exist before a screen can show it or an automation can work from it.
- In a change slice, the read models an event updates are drawn to the right of that event.

Within a change slice, the trigger is drawn directly above its command, and the command directly above its events. These happen together, at one point on the timeline, so they share a column. A slice with several triggers draws each one in its own lane, all in the slice's column, with an arrow from each to the command.

### C.2 Columns and lanes

- **Columns:** one per slice, in the order of `slices`.
- **Lanes, top to bottom:**
  1. One lane per actor, holding that actor's screens (§10). Screens without an actor share a "Screens" lane.
  2. One lane per external system (§11).
  3. Automations.
  4. Commands and read models.
  5. One lane per aggregate, holding its events.

### C.3 Colours

Following Event Modeling convention: commands are blue, events orange, read models green, and screens white. Automations are marked with a gear (⚙).

### C.4 Wireframes

A screen is drawn in each slice that uses it, so each slice can show the screen as it looks there. Tools **SHOULD** show the wireframe on the screen's sticky, for example as a thumbnail that opens full size, using the slice's own `wireframe` (§12.5, §12.6) and otherwise the screen's (§10.2). A `wireframe` that isn't an image, such as a link to a design tool, is shown as a link. A tool that opened the model from a URL resolves relative paths against that URL.

## Changes from v-alpha-002

v-alpha-003 removes features rather than adding them. Each removed feature had a simpler equivalent already in the language.

- **Removed: YAML anchors, aliases and merge keys** (§5). References are always names. This removes the anchor rules, the define-before-use rule, and the `x` marker. Sections can now appear in any order.
- **Changed: view updates** (§12.4). `- <<: *UserView` with `prop: x` lines becomes `- UserView: [prop, …]`. Restating a property's type is no longer allowed.
- **Changed: one name per primitive type** (§6.3), and fewer primitives. The aliases (`guid`, `string`, `integer` and so on) are gone, as are `float`, `time`, `dur` and `uri`. Any of them can be added back later without breaking documents.
- **Changed: one way to write a list type** (§6.1). `[s]` is gone; use `s[]`. For a list of objects, define a named type and use `Name[]`.
- **Changed: one rule for references** (§5). In a compliant document every reference must resolve, including screens and automations. In a sketch, undefined names are warnings.
- **Renamed: `wfes` is now `automations`** (§9), and the trigger and reader keys are `automation:`.
- **Removed: `wfes` on change slices.** An automation now always works from a view: a view slice says it reads the view, and `trigger: { automation: … }` says which commands it issues. W4 checks for automations that read no view.
- **Changed: `event` and `events` are merged** into one `events` named list (§12.3). Each item is `EventName: props`, or just the name in a sketch.
- **Changed: a command is written like an event** (§12.2): `command: { AddUser: props }`, or just the name. The `name:` / `props:` keys are gone.
- **Removed: the (extension) labels.** Everything in this document is part of the spec.
- **Removed: warning W1** (past-tense and imperative names). It was a heuristic, better suited to a linter. The remaining warnings are renumbered W1–W4.
- **Changed:** the `status` section is folded into §12.1, and view slices move to §12.6.
- **Added: `Declined`** as a recommended `status` value (§12.1), for a slice the team decided not to build, with the reason in its `description`. W5 checks for the reason. Added on 2026-10-05.
- **Changed: `story` is replaced by `meta`** (§12.7), which holds the story and any other information the team keeps on a slice. Changed on 2026-10-06.
- **Added: `existing`** on slices (§12.1), for a slice that is already built. It is independent of `status`, so an existing slice can still need work. Added on 2026-10-06.
- **Added: parts** (§3.2). A root file's `include` lists other files of the model, merged in order. E8 checks the paths and the parts. Added on 2026-10-06.
- **Added: `userStory`** on slices (§12.1), for the user story behind the slice. Added on 2026-10-16.
- **Added: `wireframe` on screen triggers and readers** (§12.5, §12.6), for an image of the screen as it looks in that slice. A relative `wireframe` path is relative to the file it is written in (§10.2). E5 covers a `wireframe` given with an automation or a system. Added on 2026-10-18.
- **Changed: versioning** (§15) defines beta versions, corrections and breaking changes, and makes the §14 codes stable from the first beta version on. Appendix B groups the open questions by whether they must be answered before beta. §14 points to the new conformance suite. Changed on 2026-11-29.
- **Decided: chapters and `status`** (Appendix B). Chapters, when added, will refer to slices in one flat list, with each slice in exactly one chapter. `status` stays free text, and any value is allowed (§12.1). Decided on 2026-11-29.
- **Changed: E5 is split** (§14). E5 keeps a slice that is neither kind or mixes both. A value with the wrong shape, such as `existing`, `meta` or `wireframe`, is now E9. So is a section that isn't a list, which no code covered before. Changed on 2026-11-29.
- **Added: a list of triggers** (§12.5), for a command issued from more than one place, such as two screens. A single trigger is still a mapping. E9 covers a list with fewer than two triggers, one named twice, or an `automation`. Added on 2026-11-29.
- **Added: error E10** (§3.1, §14) for a key the spec does not define. Such a key was already an error, without a code. Added on 2026-11-29.
- **Changed: property maps take no extension keys** (§3.1). A key such as `x-color` in a property map is an error (E10), as the schema already checked. Changed on 2026-11-29.
- **Migrating:** change `apiVersion` to `teml.org/v-alpha-003`, then:
  - replace every alias (`*Name`) with the element's name and delete the anchors;
  - rewrite merged view references as `- ViewName: [touched, props]`;
  - replace type aliases with the short names, and `[T]` with `T[]` (moving lists of objects into named types);
  - rename `wfes` to `automations` and `wfe:` to `automation:`;
  - replace `event: { name: X, props: P }` with `events: [ { X: P } ]`;
  - replace `command: { name: X, props: P }` with `command: { X: P }`, using the slice name for X when `name` was omitted;
  - replace `story: X` with `meta: { Story: X }`;
  - for each `wfes:` on a change slice, add a to-do view that the slice updates and a view slice whose `readBy` names the automation.
