# Worked Examples

Every pure function in `packages/domain` must reproduce these examples exactly in its tests. Prices are the **estimates** from RentalOS `idea.md` §6.1 (4 December 2026), used here as test data only; real prices always come from the RentalOS plan catalogue. All amounts are USD in minor units (cents) internally; shown here in dollars. If a rule here conflicts with the plan catalogue RentalOS publishes, stop and ask.

## Test catalogue (fixture `plans.fixture.json`)

| Plan | Per vehicle per month | Minimum per month | Yearly rule |
| --- | --- | --- | --- |
| Starter | $5.00 | $149.00 | Pay 10 months for 12 ("two months free") |
| Growth | $9.00 | $499.00 | Same |
| Enterprise | From $14.00 | Quote | Calculator shows "from" only |

| Add-on | Price | Unit (assumption to confirm, README open question 2) |
| --- | --- | --- |
| Leasing (M10) | $3.00 per month | per leased vehicle |
| Chauffeur (M09) | $4.00 per month | per chauffeur vehicle or driver (the larger of the two counts the visitor enters) |
| Telematics (M18) | $2.00 per month | per connected vehicle (hardware or OEM fees passed through at cost, shown as a note, not priced) |

Rules:

1. Plan base = per-vehicle price × vehicles; if lower than the plan minimum, the minimum applies (only to the plan base, not to add-ons).
2. Add-ons = add-on price × its own quantity; each quantity is at most the fleet size (chauffeur drivers excepted).
3. Monthly total = plan base + add-ons.
4. Yearly total = monthly total × 10; "monthly equivalent" = yearly total ÷ 12, rounded half-up to the cent; saving = monthly total × 12 − yearly total.
5. Vehicles must be a whole number from 1 to 100,000; above 2,000 the calculator also shows "Talk to us about volume pricing".
6. Enterprise never shows a total; it shows "from $14.00 per vehicle per month" and the vehicle count, with "Contact sales".

## WE-W01 Starter below the minimum

20 vehicles, Starter, monthly: 20 × $5.00 = $100.00 < $149.00 → **$149.00 per month**. Breakdown shows "Minimum $149.00 applies".

## WE-W02 Growth above the minimum

100 vehicles, Growth, monthly: 100 × $9.00 = **$900.00 per month**.

## WE-W03 Growth yearly

100 vehicles, Growth, yearly: $900.00 × 10 = **$9,000.00 per year**; monthly equivalent $9,000.00 ÷ 12 = **$750.00**; saving $10,800.00 − $9,000.00 = **$1,800.00**.

## WE-W04 Starter yearly at the minimum

20 vehicles, Starter, yearly: monthly total $149.00 (minimum) × 10 = **$1,490.00 per year**; monthly equivalent 1,490.00 ÷ 12 = 124.1666… → **$124.17**; saving $1,788.00 − $1,490.00 = **$298.00**.

## WE-W05 Add-ons

100 vehicles, Growth, monthly, leasing on 30 vehicles, telematics on 100 vehicles:

| Line | Amount |
| --- | --- |
| Growth 100 × $9.00 | $900.00 |
| Leasing 30 × $3.00 | $90.00 |
| Telematics 100 × $2.00 | $200.00 |
| **Monthly total** | **$1,190.00** |

## WE-W06 Minimum applies to the plan base only

30 vehicles, Growth, monthly, chauffeur add-on with 10 vehicles and 12 drivers: plan base 30 × $9.00 = $270.00 < $499.00 → $499.00; chauffeur max(10, 12) = 12 × $4.00 = $48.00; **monthly total $547.00**.

## WE-W07 Odd vehicle count, yearly with add-on

7 vehicles, Starter, yearly, telematics on 7: monthly = $149.00 (minimum) + 7 × $2.00 = $163.00; yearly = **$1,630.00**; monthly equivalent 1,630.00 ÷ 12 = 135.8333… → **$135.83**; saving $1,956.00 − $1,630.00 = **$326.00**.

## WE-W08 Approximate local currency

Prices are billed in USD; the selector shows an approximate amount using the day's rate from the RentalOS catalogue (`fxRates`, ECB-based in RentalOS) with half-up rounding to the **whole** local unit, prefixed "≈" and labelled "approximate, billed in USD".

| USD amount | Rate (test fixture) | Exact | Shown |
| --- | --- | --- | --- |
| $900.00 | 1 USD = 3.6725 AED | 3,305.25 | ≈ AED 3,305 |
| $149.00 | 1 USD = 84.90 INR | 12,650.10 | ≈ INR 12,650 |
| $1,190.00 | 1 USD = 45.35 MUR | 53,966.50 | ≈ MUR 53,967 |
| $750.00 | 1 USD = 0.9210 EUR | 690.75 | ≈ EUR 691 |

The rate is a decimal string in the catalogue; the conversion uses integer arithmetic on minor units and a scaled rate (no floats), as RentalOS `convertMoney` does.

## WE-W09 Vehicle count validation

| Input | Result |
| --- | --- |
| 0 | Error "Enter at least 1 vehicle" |
| 12.5 | Error "Enter a whole number" |
| 2,001 | Valid; shows volume pricing note |
| 100,001 | Error "Contact sales for fleets above 100,000 vehicles" |

## WE-W10 ROI calculator: counter time

Inputs: 600 check-outs and 600 check-ins per month; current check-out 9 minutes, current check-in 7 minutes; staff cost $8.00 per hour. RentalOS design targets: check-out 4 minutes, check-in 3 minutes.

| Line | Calculation | Result |
| --- | --- | --- |
| Check-out time saved | 600 × (9 − 4) = 3,000 min | 50.0 h |
| Check-in time saved | 600 × (7 − 3) = 2,400 min | 40.0 h |
| Total | 5,400 min | **90.0 h per month** |
| Value | 90.0 × $8.00 | **$720.00 per month** |

If a current time is at or below the target, that line saves 0 (never negative). Hours shown to one decimal, half-up. The result card says: "Estimate based on your inputs and RentalOS design targets, not measured results."

## WE-W11 ROI calculator: damage recovery (optional inputs)

Inputs: 40 damage cases per month, average repair $180.00, current recovery rate 35%, target recovery rate entered by the visitor 60% (default empty; the calculator never pre-fills a target for damage).

Extra recovered = 40 × $180.00 × (60% − 35%) = 7,200.00 × 0.25 = **$1,800.00 per month**. Percentages are whole numbers 0–100; if target ≤ current, result is $0.00. Same estimate label.

## WE-W12 Signup state machine

| From | Event | To |
| --- | --- | --- |
| started | code verified | verified |
| started | 7 days without verification | expired |
| verified | company submitted | provisioning |
| provisioning | RentalOS 201 | provisioned |
| provisioning | RentalOS 409 `signup_exists` | duplicate |
| provisioning | 30 minutes of failed retries | failed |
| failed | staff retry | provisioning |
| provisioned | `platform.tenant.activated` | activated |
| activated | `platform.onboarding.completed` | onboarded |
| activated or onboarded | `platform.subscription.started` | converted |
| any after provisioned | `platform.tenant.closed` | closed |

Any other transition is refused by `nextSignupState` with `invalid_transition`. Webhooks arriving out of order (for example `onboarding.completed` before `tenant.activated`) move forward to the later state, never back.
