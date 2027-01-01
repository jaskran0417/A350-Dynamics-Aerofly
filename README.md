# A350 Dynamics

**A350 Dynamics** extends the Airbus A350-1000 in **Aerofly FS Global for Android**, building on the original purchased aircraft DLC.

## Features

The modification adds interconnected fuel-delivery models, including pumps, valves, transfer, crossfeed, jettison, fuel-temperature behavior and engine fuel starvation. It also expands hydraulic pressure and braking behavior, wheel and brake temperatures, electrical dependencies, flight-control responses, landing-gear logic, and ECAM cautions, memos and procedures. The original simulator GPWS warnings are retained.

## Public A350 Dynamics v1.2.1

A350 Dynamics v1.2.1 is the latest public Android systems extension. The public release includes the interconnected advertised systems and custom ECAM warnings, cautions, memos and procedures. The One-Step Patcher integrates these with the user's own original A350 checklist and co-pilot settings inside a single TME; no separate checklist or co-pilot file is required. Indications appear only when their triggering conditions are met, not continuously during normal flight. New reports and improvements remain welcome.

## Supported platform and original files

**Android only.** A350 Dynamics v1.2.1 is intended for Aerofly FS Global on Android. **Do not download or install this release for PC or iOS.** This project does not promote, endorse, recommend or provide instructions for modifying, patching, replacing or redistributing original Aerofly application or DLC files on any platform. The supported Android procedure uses a separate optional override TME alongside the unchanged purchased A350-1000 DLC.

## Usage & Redistribution

A350 Dynamics is and will remain a free community project. Reuploading or redistributing the mod, sharing modified versions, or using my original code, custom systems or other original project assets in any other mod requires my prior written permission. This applies to mods for any aircraft or platform, whether free or paid. Giving credit does not replace permission.

These terms apply to every release of A350 Dynamics, including the initial release, all previous and current versions, future releases and updates, and modified builds containing my original contributions.

These terms apply to my original contributions. Third-party material remains subject to its own licenses. See [LICENSE.txt](LICENSE.txt) and the [website usage policy](https://jaskran0417.github.io/A350-Dynamics-Aerofly/#credits/usage-redistribution).

## Public releases and version history

The website's **Releases & Changelog** page is an informational catalog of publicly released versions, their features, changes and release details. The v1.0 release-history entry has **no download link**. Older versions remain visible as release notes only when a new version is published.

The separate **One-Step Patcher** serves only the latest approved release, currently v1.2.1. Select the complete and untouched latest original purchased A350 DLC for either a new installation or an update. The full archive and both TMC files must match the supported SHA-256 fingerprints. The browser reconstructs the checklist and co-pilot settings locally and inserts them into the optional systems core. Neither an extracted checklist nor an earlier mod TME is accepted for v1.2.1. No DLC file is uploaded or modified.

## v1.2.1 release notes

This update expands the physical fuel, APU, pneumatic, air-conditioning, icing and anti-ice models; adds and refines ECAM procedures; improves FMS fuel references and managed-speed behavior; and refines electrical supply, powered presets, cockpit shutdown and taxi braking. SEC2 uses actual normal or qualified emergency DC power. Original pilot and co-pilot eye points are restored while camera movement and damping remain. The patcher verifies the complete supported original DLC and reconstructs both required TMC files locally.

**BLOCK/FOB reference capture:** At simulator initialization, the system captures the native FMS BlockFuel value as its initial planning reference. During eligible ground preflight with both engines off and no engine fuel flow, it captures and holds the actual cockpit FOB, calculated from left-wing, right-wing and centre usable fuel. This is a planning-reference capture; it does not itself change the physical fuel quantity loaded at spawn.

**Refuelling permission (OK) gate:** A refuel session is permitted only on the ground while stationary, with the fuel-management system, refuel valves and flight-warning computer powered; both engine master switches off; jettison and both crossfeeds off; manual wing-to-centre transfer not selected; simulator initialization complete; and a positive stored Block target below tank capacity.

**Dynamic refuelling:** The system captures the planned Block target and current physical cockpit FOB, calculates the required uplift, adapts flow to the required quantity, ramps flow up at the start and tapers it near the target. Separate left-wing, right-wing and centre-tank inlets are controlled by available tank capacity and forward pressure. Physical fuel-inventory change is monitored, with no-flow, interruption, overshoot, capacity-stall and invalid-defuel fault handling. Confirmed active flow drives the REFUEL IN PROGRESS memo.

[Read the full v1.2.1 changelog on the website](https://jaskran0417.github.io/A350-Dynamics-Aerofly/#release/v1.2.1).

## v1.2 release notes

A350 Dynamics v1.2 is a **compatibility-only update** for Aerofly FS Global 01.07.04.02 and the updated purchased A350-1000 DLC. It corrects five inherited engine/APU fuel flow and fuel-used class changes introduced by the new DLC, preserves independently resettable second-engine-start fuel references, and retains the physically gated fuel system and all existing ECAM warnings and procedures. No checklist additions are required: the original and combined checklists are unchanged from v1.1.

At the time of v1.2, the One-Step Patcher accepted the original checklist/DLC or a verified earlier mod. That historical input policy does not apply to v1.2.1. This does not guarantee compatibility with older versions of the simulator itself, which may use different native fuel object types.

The v1.1 and v1.0 release notes below remain historical and their published file fingerprints are retained for upgrade verification.

## v1.1 release notes

- **Cold & Dark control-surface resting positions:** Elevators, inner/outer ailerons, and rudder have updated unpowered preset positions.
- **Stock A350 FMC EFOB correction:** The original A350 DLC's FMC could estimate destination EFOB incorrectly. A350 Dynamics v1.1 corrects that **stock aircraft calculation path**, feeding the mod-linked cockpit FOB into fuel prediction and displaying its predicted destination fuel output. This does not describe a regression introduced by the mod.

At the time of v1.1, the builder confirmed the selected filename, source size, verification result, and the completed TME download filename. Original input and earlier complete A350 Dynamics TME input were both validated locally; no selected file is uploaded to the website.

The combined ECAM checklist is unchanged from v1.0. Existing v1.0 users can select their previously generated full TME to reuse the verified checklist and build one complete v1.1 replacement. First-time users can still select the original DLC or checklist. A static package-integrity check does not substitute for simulator testing.

## Build and install

Open the [A350 Dynamics website](https://jaskran0417.github.io/A350-Dynamics-Aerofly/#index) and choose **One-Step Patcher**. For both new installations and updates select the complete latest purchased A350 DLC. The builder verifies the source and generates one complete optional TME. The current public release is v1.2.1.

Follow the illustrated Android installation guide to place the generated TME beside your original DLC. The purchased DLC is not modified, and its original checklist and co-pilot settings are processed locally in your browser.

*Unofficial community project; not affiliated with IPACS, Airbus or any airline.*
