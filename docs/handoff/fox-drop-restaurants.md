# Handoff: restaurant features for FOX DROP

Written on 2026-12-28. The owner removed restaurants and cafes from Mustawfi. This file keeps the removed features so they can be carried to the FOX DROP project by the owner. **It is not part of Mustawfi's scope**, and nothing here has been written into FOX DROP.

## Owner's decisions (2026-12-28)

1. FOX DROP will get its own complete restaurant system: cashier, accounting and ERP for restaurants. It is an idea for later, not for now.
2. There is no link between it and Mustawfi.
3. Ideas from the owner: electronic menu, restaurant cashier, electronic pager, electronic loyalty cards, accounting for the restaurant.

## Features removed from Mustawfi

The `RST` codes are Mustawfi's old IDs, kept only to trace the origin. "Exists in" comes from the study of Al-Ameen and Wakeed (documentation and permissions, not hands-on use).

| Old ID | Arabic name | Arabic description | Requirement | Exists in |
|---|---|---|---|---|
| RST-01 | صالات وطاولات | مخطط بصري وحالة كل طاولة | Floors and tables with a visual map | Al-Ameen, Wakeed |
| RST-02 | صالة وسفري وتوصيل | لكل نوع أسعاره ورسومه | Dine-in, takeaway and delivery with own prices and charges | Al-Ameen |
| RST-03 | شاشة المطبخ | أقسام وأوقات تحضير وتنبيه التأخر | Kitchen display with stations, timers and delay alerts | Al-Ameen |
| RST-04 | طباعة حسب القسم | مشاوي ومشروبات وحلويات، كل قسم بطابعته | Order printing per kitchen station | Al-Ameen, Wakeed |
| RST-05 | إضافات ومكونات | بلا بصل، جبنة زيادة، بسعر أو دون سعر | Modifiers with or without price | Al-Ameen |
| RST-06 | وصفات وكلفة الوجبة | تصرف المواد وتحسب ربح كل صنف | Recipes that consume stock and show dish margin | Al-Ameen |
| RST-07 | تقسيم الفاتورة ودمج الطاولات | بالأشخاص أو الأصناف | Split bills and merge or move tables | Al-Ameen |
| RST-08 | تطبيق المضيف | يأخذ الطلب من الطاولة بالهاتف | Waiter app for table orders | Al-Ameen |
| RST-09 | قائمة طعام وطلب بالرمز | يرى الزبون القائمة على هاتفه ويطلب منها، ويحدثها المدير فورًا | QR digital menu updated instantly, with optional self-ordering | Al-Ameen (partial) |
| RST-10 | حجوزات | طاولات ومناسبات بعربون | Reservations and events with deposit | neither |
| RST-11 | سائقون ومناطق وأجور توصيل | وعمولة شركات التوصيل | Drivers, zones, delivery fees and delivery-company commission | Al-Ameen |
| RST-12 | الهدر ووجبات الموظفين | مسجلة ومعروفة الكلفة | Waste and staff meals with cost | Al-Ameen (partial) |
| RST-13 | ساعات الذروة والإلغاءات | وأفضل المضيفين والأصناف | Peak hours, cancellations and best performers | Al-Ameen |
| RST-14 | سجل اتصالات التوصيل | يظهر الزبون وعنوانه عند الاتصال | Caller lookup showing customer and address | Al-Ameen |
| RST-15 | مكالمات ضائعة | قائمة لمعاودة الاتصال | Missed-call follow-up list | Al-Ameen |
| RST-16 | بدل خدمة وإكراميات | بدل يُضاف آليًا، وإكراميات توزع على الموظفين | Automatic service charge and tips shared among staff | neither |
| RST-17 | فاتورة تُفتح مع الطاولة | وقت الفتح والإغلاق وعدد الضيوف، حسب شروط منشورة لم تتأكد رسميًا | Invoice opened with the table: open and close time, guest count (published requirement, not officially confirmed) | neither |
| RST-18 | طلب المطبخ دون مبالغ | حسب شروط منشورة لم تتأكد رسميًا | No amounts on kitchen tickets or internal slips (published requirement, not officially confirmed) | neither |

`RST-17` and `RST-18` come from requirements published by a software company. The tax authority's own text was not found, so confirm them before building.

## Suggestions, not decided by the owner

- Size the accounting for a restaurant: cash, purchases, stock, dish cost, payroll, taxes and daily profit. A general ERP is not needed.
- Start after the delivery product is launched.
- The dine-in cashier must keep working without internet.
- Restaurant staff should change their own dine-in menu at once, without waiting for a platform review.
- Keep dine-in sales data separate from delivery commission data, and let a restaurant use the system without the delivery service. Otherwise restaurants may not trust it.
- Pager: start with a notice on the customer's phone and a number screen before buying devices.
- Keep a restaurant's own loyalty card separate from the points of the delivery app.
- Card or gift balances that hold customer money may need a licence: ask a lawyer first.

## Boundary with Mustawfi

Tables, or preparing an order for the guest, belong to the restaurant system. A bakery or sweets shop that produces goods and sells them ready-made stays with Mustawfi (production and point of sale).
