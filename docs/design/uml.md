# UML diagrams

## Use cases

```mermaid
flowchart LR
    C([Customer])
    A([Admin])
    C --> U1(Browse store)
    C --> U2(View product page)
    C --> U3(Send order)
    A --> U4(Log in)
    A --> U5(Manage products, categories, media)
    A --> U6(Choose and preview template)
    A --> U7(Manage orders)
    A --> U8(View statistics)
```

## Sequence: placing an order

```mermaid
sequenceDiagram
    actor C as Customer
    participant F as React
    participant B as Spring Boot API
    participant DB as MySQL
    C->>F: Fill order form
    F->>B: POST /api/public/orders
    B->>B: Rate limit and validate
    B->>DB: Load published product
    B->>DB: Save order and item (status NEW)
    B-->>F: 201 Created
    F-->>C: Confirmation and WhatsApp button
    C->>C: Open WhatsApp with prefilled message
```

The client sends only the product ID and quantity. The server reads the price from the database.

## Order statuses

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> NO_ANSWER
    NEW --> CONFIRMED
    NEW --> CANCELLED
    NO_ANSWER --> CONFIRMED
    NO_ANSWER --> CANCELLED
    CONFIRMED --> SHIPPED
    CONFIRMED --> CANCELLED
    SHIPPED --> DELIVERED
    SHIPPED --> RETURNED
    DELIVERED --> RETURNED
```