# Plugin-Elemente für Upfront

Plugins können die vorhandene Elementregistrierung und den Tab „Plugins“
verwenden. Eine Ergänzung der fest eingebauten Startliste ist nicht nötig.

## PHP-Registrierung

Die optionale Integration am Hook `upfront-core-initialized` laden. Dort stehen
die Upfront-Klassen und `upfront_add_layout_editor_entity($name, $url)` bereit.
Ohne Upfront wird der Hook nicht ausgelöst; das Plugin bleibt unabhängig.

Die URL muss ein RequireJS-Modul bezeichnen. Das Modul wird über
`Upfront.mainData.layoutEditorRequirements.entities` vor dem Laden des Layouts
angefordert. Die bestehenden Filter `upfront-settings-requirement_paths` und
`upfront-settings-layout_editor_requirements` bleiben verfügbar.

Editor-Daten über `upfront_data`, übersetzte Texte über `upfront_l10n` ergänzen.
Eine PHP-Ausgabeklasse `Upfront_<view_class>` rendert das Frontend.

## JavaScript-Registrierung

Über `Upfront.Application.LayoutEditor.add_object(name, definition)` anmelden:

- `Model`: von `Upfront.Models.ObjectModel` abgeleitet.
- `View`: von `Upfront.Views.ObjectView` abgeleitet.
- `PluginElement`: von `Upfront.Views.Editor.Sidebar.Element` abgeleitete
  Drag-and-drop-Kachel. Sie erzeugt reguläre `Upfront.Models.Module` mit
  Rasterklassen und enthaltenen Objekten.
- `Settings`: reguläre Element-Einstellungen.
- `cssSelectorsId`: der gespeicherte Modelltyp.
- `cssSelectors`: benannte CSS-Selektoren.
- `cssEditorType`: `{label, id}`, wobei `id` dem `id_slug` entspricht.

Modell- und View-Klassen zusätzlich unter ihren gespeicherten Namen in
`Upfront.Models` und `Upfront.Views` bereitstellen.

Die Rasterbreite eines eigenständigen Elements gehört zum Modul, beispielsweise
`c12`. Das enthaltene Objekt startet mit `c24`, damit es die Modulbreite vollständig
ausfüllt. Individuelle Objektbreiten innerhalb von Objektgruppen bleiben erhalten.

## Verhalten ohne Plugin

Jedes Objekt speichert neben seinen Fach-Einstellungen:

- `plugin_element`: lesbarer Plugin-Name.
- `element_label`: lesbarer Elementname.

Fehlt die gespeicherte View-Klasse, zeigt Upfront im Editor einen Hinweis und
behält das ursprüngliche Modell samt Eigenschaften. Zwischengespeichertes HTML
wird nicht als Ersatz ausgeführt. Im Frontend steht anstelle der fehlenden
Ausgabe nur ein erklärender HTML-Kommentar. Nicht als Plugin-Element markierte
Objekte behalten ihren bisherigen Fallback.

## Vorschau und Berechtigungen

Vorschauen dürfen keine Buchungen, Zahlungen, Formulareinsendungen, Stimmen oder
Statistikereignisse auslösen. Keine persönlichen Inhalte im Layout-HTML cachen.
Frontend-Berechtigungen und fachliche Validierung bleiben beim Plugin.

Powerform verwendet deshalb im Editor eine nicht interaktive Auswahlvorschau.
Die veröffentlichten Inhalte werden im Plugin verwaltet; auf der Website
verwenden die Elemente die vorhandenen Powerform-Renderer. Gestaltung und
Funktionslogik der Formulare werden nicht in Upfront dupliziert.
