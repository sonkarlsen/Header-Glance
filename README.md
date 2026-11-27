# Header Glance

A calm header card for your Home Assistant dashboard: a greeting by time of day, today's date, the weather, and one short sentence with live values from your home.

![Header Glance in a light theme](images/screenshot-light.png)

English and Norwegian (bokmål). [Norsk nedenfor](#norsk).

- **Greeting and date** by time of day, with the name of the signed-in user.
- **Weather** next to the greeting: condition, temperature and today's high and low. Tap to open the forecast.
- **A sentence with chips.** Write your own sentence and put live values into it as small chips: who is home, the front door, lights on, power use, anything. Home Assistant formats each value, with units, in your language.
- **Colour means state.** A locked door is green, lights on are yellow, an unlocked door is red, plain information uses your theme's primary colour. All colours come from your theme, in light and dark mode.
- **Easy to set up.** In the visual editor, type **@** to insert an entity as a chip.
- Language, date and number formats follow your Home Assistant profile.

| Dark theme, door unlocked | Visual editor |
|---|---|
| ![Header Glance in a dark theme](images/screenshot-dark.png) | ![The visual editor](images/editor.png) |

## Install

**HACS (recommended)**

1. In HACS, open **⋮ → Custom repositories** and add `https://github.com/sonkarlsen/header-glance` with type **Dashboard**.
2. Install **Header Glance**.
3. Reload the browser. In the companion app: **Settings → Companion app → Debugging → Reset frontend cache**.

**Manual**

1. Copy `header-glance-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/header-glance-card.js` as a **JavaScript module**.
3. Reload the browser.

## Set up

Add the card from the card picker (**Header Glance**) and use the visual editor:

- **Header:** greeting by time of day, date, an optional own title, and a weather entity.
- **Text:** write the sentence. Type **@** (or press **+ Insert entity**) to add an entity as a chip, and **+ Name** for the name of the signed-in user.
- **Chips in the text:** open a chip to choose what it shows (state, an attribute or your own Jinja template), text before or after the value, the colour, and what a tap does.

Or in YAML:

```yaml
type: custom:header-glance-card
weather_entity: weather.home
weather_tap_action:
  action: navigate
  navigation_path: "#weather"
content: >-
  {{sensor.people_home}} people are home and the front door is {{lock.front_door}}.
  {{sensor.lights_on}} are on and we use {{sensor.power}}.
chips:
  sensor.lights_on:
    suffix: lights
    tap_action:
      action: navigate
      navigation_path: "#lights"
```

### Options

| Option | Default | Description |
|---|---|---|
| `greeting` | `true` | Greeting by time of day with the user's name. |
| `show_date` | `true` | Today's date above the greeting. |
| `title` | – | Your own title instead of the greeting. `{{user}}` is replaced by the user's name. |
| `weather_entity` | – | A `weather.` entity to show next to the title. |
| `weather_tap_action` | more-info | What a tap on the weather does. |
| `content` | – | The sentence. `{{domain.entity}}` inserts a chip, `{{user}}` the user's name, `[[ jinja ]]` a template. |
| `chips` | – | Settings per chip, by entity id (see below). |
| `show_background` | `false` | Show the card background from your theme. |
| `show_border` | `false` | Show the card border from your theme. |

Chip settings:

| Option | Description |
|---|---|
| `display` | `state` (default), `attribute` or `template`. |
| `attribute` | The attribute to show when `display: attribute`. |
| `template` | A Jinja template to show when `display: template`. |
| `prefix`, `suffix` | Text before or after the value inside the chip. |
| `color` | `auto` (by state), a theme colour such as `green` or `amber`, or any CSS colour. |
| `icon` | Override the entity's icon. |
| `tap_action`, `hold_action`, `double_tap_action` | Standard Home Assistant actions. Tap opens the entity's details by default. |

### Coming from mysmart-prose-card

Header Glance reads the older `{{button:id}}` format. Change `type:` to `custom:header-glance-card` and open the visual editor: buttons with an entity are turned into chips, and the header becomes the title. Save to keep the new format.

---

## Norsk

Et rolig toppkort for dashbordet i Home Assistant: en hilsen etter tid på døgnet, dagens dato, været og én kort setning med verdier fra hjemmet ditt.

![Header Glance på norsk](images/screenshot-light-nb.png)

- **Hilsen og dato** etter tid på døgnet, med navnet til den som er logget inn.
- **Været** ved siden av hilsenen: værtype, temperatur og dagens høyeste og laveste. Trykk for værmeldingen.
- **En setning med brikker.** Skriv din egen setning og sett inn verdier som små brikker: hvem som er hjemme, inngangsdøren, lys som er på, strømforbruk og annet. Home Assistant formaterer verdiene, med enhet, på ditt språk.
- **Farge betyr tilstand.** Låst dør er grønn, lys på er gult, ulåst dør er rød, vanlig informasjon har temaets hovedfarge. Alle farger kommer fra temaet ditt, i lyst og mørkt modus.
- **Enkelt å sette opp.** I den visuelle editoren skriver du **@** for å sette inn en entitet som brikke.
- Språk, dato og tallformat følger profilen din i Home Assistant.

### Installering

1. I HACS: **⋮ → Egendefinerte repositorier**, legg til `https://github.com/sonkarlsen/header-glance` med type **Dashbord**.
2. Installer **Header Glance**.
3. Last nettleseren på nytt. I appen: **Innstillinger → Companion app → Feilsøking → Tilbakestill frontend-hurtigbuffer**.

### Oppsett

Legg til kortet fra kortvelgeren (**Header Glance**) og bruk den visuelle editoren. Skriv setningen, og skriv **@** der en verdi skal stå. Åpne en brikke for å velge hva den viser, tekst før eller etter verdien, farge og hva et trykk gjør. Valgene i YAML er beskrevet over.

### Fra mysmart-prose-card

Header Glance leser det eldre `{{button:id}}`-formatet. Bytt `type:` til `custom:header-glance-card` og åpne den visuelle editoren: knapper med entitet blir brikker, og overskriften blir tittel. Lagre for å beholde det nye formatet.
