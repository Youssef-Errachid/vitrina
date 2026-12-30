# Wireframes (mobile first)

In Arabic, every layout is mirrored (RTL).

## Product page: /p/{slug}

```
+----------------------------+
| Vitrina        [AR|FR|EN]  |
| [ image / video carousel ] |
| Product name               |
| 199 MAD   (old: 299 MAD)   |
| [       Order now        ] |
| Description                |
| Features                   |
| FAQ                        |
| Related products           |
|   (admin choice, optional) |
| Order form:                |
|   Name, WhatsApp, City     |
|   Address, Quantity        |
|   [    Confirm order     ] |
+----------------------------+
```

## Order confirmation

```
+----------------------------+
|   Order received           |
|   Product x quantity       |
|   Total: ___ MAD (COD)     |
|   [   Open WhatsApp      ] |
+----------------------------+
```

## Home: /

Shown only when at least one published product has `show_on_home = true`; otherwise the collection
section and every link to `#collection` are hidden. No search or listing controls.

```
+----------------------------+
| Vitrina        [AR|FR|EN]  |
| Category marquee           |
| [product]     [product]    |
| name, price   name, price  |
+----------------------------+
```

## Admin: order list

```
+----------------------------+
| Orders      [status filter]|
| #12  Name, City      NEW   |
| Product x2, 398 MAD        |
| [WhatsApp] [Change status] |
+----------------------------+
```

## Admin: product form

```
+----------------------------+
| Category, Slug             |
| Price, Old price           |
| [ ] Show on home page      |
| Tabs: AR | FR | EN         |
|   Name, Description        |
|   Features, FAQ            |
| Media: [upload] [reorder]  |
| Template, Color, Sections  |
| [Preview] [Draft] [Publish]|
+----------------------------+
```