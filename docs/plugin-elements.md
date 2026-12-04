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
  `preset_scope` ergänzt bei Bedarf den Preset-Selektor, etwa um den
  inneren Inhaltsbereich ` .upfront-mein-element-content`. Dieser muss im
  Editor und Frontend identisch sein; der äußere `upfront-output-*`-Wrapper
  ist dafür ungeeignet, da er im Frontend selbst die Presetklasse trägt.
  So bleibt auch frei geschriebenes Preset-CSS auf diesen Elementtyp beschränkt.
  Mit `preset_container: true` können die benannten Selektoren auch diesen
  Inhaltscontainer selbst gestalten, statt einen weiteren Nachfahren zu verlangen.

Modell- und View-Klassen zusätzlich unter ihren gespeicherten Namen in
`Upfront.Models` und `Upfront.Views` bereitstellen.

Die Rasterbreite eines eigenständigen Elements gehört zum Modul, beispielsweise
`c12`. Das enthaltene Objekt startet mit `c24`, damit es die Modulbreite vollständig
ausfüllt. Individuelle Objektbreiten innerhalb von Objektgruppen bleiben erhalten.

## Native Presets

Auch Plugin-Elemente verwenden das reguläre `Appearance`-Panel mit
`PresetManager`, statt einen eigenen direkten CSS-Zugang anzubieten.
`preset: 'default'` und `usingNewAppearance: true` gehören zu ihren Defaults.
Die Integration verwendet `preset-settings/util`, die regulären
Gestaltungsmodule und eine gemeinsame PHP-/JavaScript-Stilvorlage.

Für mitgelieferte Styles kann der Preset-Server von
`Upfront_Plugin_Presets_Server` erben. Er definiert Elementnamen, Stilvorlage,
Preset-Defaults und `get_bundled_presets()`, anschließend registriert ihn
`serve()`. `get_model_type()` liefert den exakten gespeicherten Modellnamen,
damit auch die Frontend-Ausgabe und Breakpoint-Presets den Server zuordnen.
Die native Speicherung, Berechtigungen, Auswahl, Rücksetzung und
CSS-Ausgabe bleiben erhalten. Child-Theme-Vorgaben übersteuern mitgelieferte
Styles; gespeicherte Änderungen haben Vorrang. Pro Elementtyp wird eine
eigene konkrete Serverklasse verwendet.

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

MarketPress stellt Produktliste, Einzelprodukt, Kaufbutton und Warenkorb bereit.
Jeder Typ hat einen eigenen Preset-Server und den inneren Scope
`.upfront-marketpress-<typ>-content`. Die Vorschau verwendet öffentliche
Produktdaten und nicht interaktive native Klassen; der Beispielwarenkorb liest
keinen Kundenwarenkorb. Shop-Skripte und globale MarketPress-Styles werden nicht
für die Editorvorschau geladen. Auf der Website laufen die nativen Renderer;
bei Warenkorbelementen wird der AJAX-Warenkorbkontext schon vor der Skriptausgabe
gesetzt, damit Mengenänderungen und Entfernen auch die Summen aktualisieren.

Der Terminmanager stellt Terminbuchung und separate Dienstleistungs- und
Dienstleisterauswahlen bereit. Das Buchungselement kombiniert die nativen
Shortcodes einschließlich Kalender, Bestätigung und Zahlung. Seine Auswahlen
lassen sich deaktivieren, wenn die separaten Elemente verwendet werden, da
die nativen Selektoren auf derselben Seite nicht doppelt vorkommen dürfen.
Die Editorvorschau enthält ausschließlich nicht interaktive Beispieldaten.

PS Maps ergänzt ein Kartenelement zur Auswahl bestehender Karten. Der native
Renderer übernimmt die Ausgabe auf der Website und füllt die Rasterbreite;
Karteneinstellungen und Höhe bleiben im Plugin. Die statische Editorvorschau
lädt weder Kartendaten noch Google-Maps-Skripte. Presets gestalten den
Kartenrahmen und die pluginseitigen Informationen, nicht die Google-Kartenkacheln.

PS Community stellt Mitgliederverzeichnis, Profil, Aktivitätswall, Gruppen und
Freunde bereit. Die Vorschau enthält ausschließlich statische Beispieldaten;
Frontend-Ausgabe und Zugriffsprüfung bleiben bei den Community-Shortcodes.
Deaktivierte Community-Module werden angezeigt, aber mit einem Hinweis versehen.
Die nativen Assets werden anhand des Layouts frühzeitig geladen. Profil und
Aktivitätswall sollten wegen gemeinsamer nativer IDs nicht mehrfach auf derselben
Seite vorkommen; die Profilseite muss in PS Community eingerichtet sein.
