=== UpFront Framework ===
Contributors: PSOURCE
Theme URI: https://github.com/Power-Source/upfront
Tags: classicpress-theme, classicpress, theme, framework, awesome
Requires at least: 5.0
Requires CP: 2.7
Tested up to: 7.1.4
ClassicPress: 2.7.4
Stable tag: 1.4.6
Requires PHP: 8.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Eine benutzerfreundliche, extrem vielseitige und unendlich anpassbare Drag-and-Drop-ClassicPress-Designplattform.

== Description ==

Grenzenlose Theme-Möglichkeiten
Stelle Dir vor, Du öffnest Photoshop, entwirfst Dein Layout, klickst auf Speichern und das war's – es ist online und funktioniert.

= Das ist UpFront! / This is UpFront! =

Installiere ein Upfront-Starter-Design, passe es nach Deinen Wünschen an oder erstelle es komplett neu und sieh Dir Deine Änderungen in Echtzeit an. 
Es ist nicht nur ein Page Builder, der durch Boxen, Schieberegler und Einstellräder begrenzt ist, sondern jedes Element in beliebigem Maße mit vollständiger Designkontrolle modifiziert.

= Die Tools von Upfront erleichtern die Anpassung =

Upfront verwendet Elemente und Regionen, um Dir maximale Flexibilität beim Erstellen Deiner Webseite zu bieten. 
Es ist anders als jedes ClassicPress-Theme, das Du jemals verwendet hast. Jedes Element ist für feinkörnige Anpassungen ausgelegt, von integrierten Optionen bis hin zu benutzerdefinierten Stilen.

= Flexibles Styling =

Steuere einzelne Elemente UND verwalte den Stil global auf Deiner gesamten Webseite. 
Füge Designfarben hinzu, pass Typografie an und bearbeite globale Einstellungen ohne eine einzige Codezeile.

= Datenschutzfreundliche Alternativen =

Karten mit OpenFreeMap, Geoapify oder MapTiler statt Google Maps, eigene Videos aus der Mediathek und eine lokale Community-Karte bieten Dir mehr Wahlfreiheit. Für externe Videos über Vimeo oder YouTube kannst Du eine Zustimmung vor dem Laden aktivieren. Das Social-Element unterstützt unter anderem Mastodon, PeerTube, Pixelfed und Bluesky.

OpenFreeMap funktioniert mit Koordinaten ohne Schlüssel; für die Adresssuche mit Geoapify oder MapTiler ist ein eigener API-Schlüssel erforderlich. Karteninhalte werden vom gewählten Anbieter geladen.

== ChangeLog ==

= 1.4.6 =
* Fix: Teiltransparente Farben werden nicht mehr mit deckenden Theme-Farben verwechselt.
* Verbesserung: Als Kopf- oder Fußzeile gekennzeichnete Regionen erhalten die passenden HTML-Elemente. Der Hook wp_body_open wird unterstützt.
* Hinweis: PS Toolkit kann Kopf- und Fußzeileninhalte falsch zuordnen, wenn andere Plugins ebenfalls Header- oder Footer-Elemente ausgeben.

= 1.4.5 =
* Fix: Exportierte Icon-Presets werden im Theme Builder wieder geladen.

= 1.4.4 =
* Fix: Neue Icon-Presets zeigen die Standardfarben in den Einstellungen; gespeicherte Icon-Farben werden auch im Frontend angewendet.
* Fix: Beim Einfügen von Elementen und Gruppen aus der Seitenleiste richtet sich das Einrasten nach dem Raster des Zielbereichs, damit die verfügbare Breite korrekt genutzt wird.

= 1.4.3 =
* Fix: Die vorhandene Gruppenaktion erscheint wieder direkt an der Auswahl statt einer zusätzlichen Gruppenleiste.
* Verbesserung: Elemente lassen sich mit Umschalt-Klick einzeln auswählen oder abwählen; Umschalt-Ziehen beginnt den Auswahlrahmen auch direkt auf Bildern und Schaltflächen.
* Verbesserung: Der Auswahlrahmen erfasst Elemente anhand ihres Mittelpunkts und ignoriert bestehende Gruppen. Bei tatsächlichen Überschneidungen oder Lücken erklärt die vorhandene Gruppenaktion das Problem.
* Fix: Elemente innerhalb eines Rasterbereichs lassen sich über die vorhandene Gruppenaktion gruppieren, ohne benachbarte Gruppen einzubeziehen oder Elemente beim Auswählen zu verschieben.
* Neu: Der Button „Gruppierung“ neben den Responsive-Einstellungen aktiviert die Auswahl durch Tippen und Ziehen; beim Ziehen am Bildschirmrand scrollt die Ansicht automatisch.

= 1.4.2 =
* Neu: Globale Gruppen mit eigenen oder fortlaufenden Namen speichern und im Tab „Gruppen“ wiederverwenden. Verknüpfte Instanzen werden gemeinsam aktualisiert; „Verknüpfung lösen“ macht eine Kopie unabhängig.
* Neu: Gemeinsame Verwaltung für globale Gruppen, Regionen und Lightboxes unter „Theme-Einstellungen → Verschiedenes“. Umbenennen erhält Verknüpfungen; entfernte Vorlagen hinterlassen lokale Kopien und werden durch ältere Layouts nicht wieder angelegt.
* Verbesserung: Gruppieren mit Umschalt-Klick, klarer Auswahl und erhaltener Modulreihenfolge. „Gruppe duplizieren“ übernimmt Inhalte, Presets und Rasteranordnung mit eigenen Kennungen und korrekter Breite; „Fertig“ ist per Tastatur bedienbar.
* Verbesserung: Verständliche Gruppen-Tooltips mit Verknüpfungsstatus und Quellnamen, eindeutige Aktionssymbole und ausgerichtete Seitenleisten-Schaltflächen. Nur das Namensfenster ist kompakt; die Verwaltungsübersicht bleibt dreispaltig.
* Verbesserung: Zuverlässigeres Ziehen in Gruppen, freie Spalten und neue Zeilen mit größeren Fangzonen und genauer Ablagevorschau. Kleine Unterschiede benachbarter Oberkanten und Höhen werden rastergerecht ausgeglichen, ohne Inhalte zu verkleinern.
* Verbesserung: Drei Rasterstufen – einfach, technisch und aus – mit Zeilen, Spaltenkanten und Elementrahmen. Alt + G und Kontextmenü bleiben nach Seitenleisten-, Regions- und Breakpointwechseln zuverlässig nutzbar.
* Fix: Speichern und Theme-Export erhalten verschachtelte Gruppen, Reihenfolge und Elementkennungen. Vorschaucaches und interne Ziehvorlagen verursachen keine falschen Gruppenkonflikte; echte Speicherfehler werden gemeldet und geben den Editor wieder frei.
* Fix: Globales Theme-CSS greift im Editor korrekt auf Gruppen, Regionen und einzelne Elemente. Die Selektorauswahl im CSS-Editor ist kompakter.
* Verbesserung (Login): Einheitliche Grundgestaltung in Editor und Website, klare Abstände und Tastaturfokus. Einstellungen betreffen nur den gewählten Formularbereich; Schriftwerte, Beschriftungen und der Wechsel zwischen Dropdown und eingebettetem Formular funktionieren zuverlässig.
* Verbesserung (Community): Echte Mitglieder, Gruppen und Aktivitäten statt Beispielkarten im Builder, mit direkter Vorschau für Anzahl und Presets sowie korrekten Symbolen. Links und Formulare bleiben beim Gestalten inaktiv.
* Fix: Lokale Plugin-Icons laden auch im Theme Builder; Community- und Veranstaltungselemente behalten ihre Einstellungen nach dem Export. Die Passwortstärke-Bibliothek verursacht beim Editorstart keinen AMD-Ladekonflikt mehr.

= 1.4.1 =
* Fix: Anführungszeichen und Sonderzeichen in Editorfeldwerten bleiben beim erneuten Öffnen der Einstellungen erhalten.
* Neu: Registrierte Plugin-Elemente werden beim Editorstart mitgeladen und können den Plugin-Tab sowie eigene CSS-Selektoren und Typbezeichnungen nutzen.
* Verbesserung: Nicht verfügbare Plugin-Elemente behalten ihre Einstellungen und zeigen im Editor einen Hinweis statt zwischengespeicherter Inhalte.
* Neu: Ein Icon-Element lässt sich im Raster platzieren und bietet eine Symbolauswahl, eigene Einstellungen und Presets.
* Fix: Die Icon-Auswahl zeigt Änderungen sofort als Vorschau und markiert das gewählte Symbol deutlicher.
* Fix: Die Icon-Liste lässt sich in der Seitenleiste wieder mit dem Mausrad scrollen.
* Fix: Neue Code-Elemente starten mit einer rastergerechten Breite. Beim Verschieben fangen iFrames und Videoflächen den Drag im Editor nicht mehr ab.
* Verbesserung: Die Symbolauswahl im Texteditor bietet alle Symbole der vorhandenen lokalen Icon-Schrift. Diese bleiben auch bei eigenen Icon-Fonts nutzbar; Textsymbole sind im CSS-Editor als Selektor verfügbar.

= 1.4.0 =
* Neu: Widgetbereiche lassen sich unter Design → Widgets anlegen und benennen; das Widgetbereich-Element bietet Auswahl, Einstellungen, Presets und passende CSS-Selektoren.
* Fix: Ein vorhandener Widgetbereich verhindert den JavaScript-Fehler der klassischen Widgetverwaltung bei Upfront-Themes.
* Verbesserung: Die Code-Editor-Toolbar ist kompakter; Datei- und Schriftaktionen liegen griffbereit neben dem Farbpicker, CodePen-Aktionen sind in einem Menü zusammengefasst.
* Fix: E-Mail-Profile im Social-Element werden als `mailto:`-Links ausgegeben; WhatsApp erhält ein passendes Symbol und wird bei Profil-Links korrekt angezeigt.
* Fix: Video- und Community-Karten-Presets werden im Editor korrekt kompiliert und greifen sowohl im Editor als auch im Frontend; das Video-Preset wird als „Video“ bezeichnet.
* Fix: Der Editor berücksichtigt die tatsächliche Inhaltsbreite einer Region bei Raster- und Drop-Berechnungen, damit Elemente dort korrekt platziert werden.

= 1.3.9 =
* Neu: Karten-Element und Regionshintergründe verwenden MapLibre mit OpenFreeMap, Geoapify oder MapTiler statt Google Maps. OpenFreeMap benötigt keinen Schlüssel; die Adresssuche ist mit Geoapify oder MapTiler und entsprechendem Schlüssel verfügbar.
* Neu: Das Video-Element bevorzugt eigene Mediathek-Videos mit Upload und optionalem Vollbild-Overlay; Vimeo und YouTube stehen als externe Quellen mit URL-Prüfung und optionaler Zustimmung bereit.
* Verbesserung: Das Social-Element stellt Fediverse-Dienste wie Mastodon, PeerTube und Pixelfed in den Vordergrund; Mastodon-Teilen nutzt eine frei wählbare HTTPS-Instanz.
* Neu: Eine lokale Community-Karte mit eigenen Links ersetzt die Facebook-Like-Box, auch bei bereits gespeicherten Elementen.
* Verbesserung: Video, Social und Community-Karte bieten Vorlagen im Tab Darstellung und zusätzliche Selektoren für eigenes CSS.
* Fix: Neue Navigationsmenüpunkte werden schneller hinzugefügt und die Menüstruktur lässt sich wieder bedienen und sortieren.
* Fix: Regionsnamen lassen sich auch bei globalen Regionen wieder direkt in den Regionseinstellungen bearbeiten und werden beim Bestätigen korrekt gespeichert.
* Fix: Der CSS-Editor bietet für Button-Elemente eigene Selektoren für Normal-, Hover- und Fokuszustand statt eines irreführenden Textcontainer-Eintrags.
* Verbesserung: Neue Code-Elemente zeigen zuerst die Wahl zwischen eigenem HTML/CSS/JS-Code und Drittanbieter-Code. Ace wird erst für eigene Codebearbeitung geladen; Dateien lassen sich laden, Code wird geprüft und Theme-Schriften können eingefügt werden.
* Fix: Die Perfect-Scrollbar-Bibliothek registriert ihre RequireJS-Modul-ID eindeutig, damit parallele Ladevorgänge im Editor keinen Konflikt verursachen.
* Verbesserung: Die Inhaltsbreite einer Region lässt sich prozentual festlegen, ohne die bestehende Full-Width-Einstellung des Regionscontainers oder das Theme-Raster zu verändern.

= 1.3.8 =
* Fix: Das Multisite-Menü der Admin-Leiste zieht die Seite bei langen Website-Namen auf kleinen Bildschirmen nicht mehr in die Breite.
* Fix: Videos mit aktiviertem Autostart starten stumm, damit Browser die automatische Wiedergabe erlauben; der Ton kann über die Videosteuerung eingeschaltet werden.
* Fix: Die Videosteuerung liegt unter dem Video statt über dem Bild und bleibt im Vollbild innerhalb des Players.
* Fix: Videos im MediaElement-Vollbild füllen auch mit zusätzlichem Renderer-Container die verfügbare Fläche und werden proportional zentriert statt am oberen Rand angezeigt.

= 1.3.7 =
* Verbesserung: Die allgemeinen Einstellungen informieren über den PSOURCE Manager und Möglichkeiten, PSOURCE Open Source zu unterstützen.
* Fix: Manuell geänderte Schriftfarben werden korrekt gespeichert und nach dem Neuladen im Frontend übernommen.
* Fix: Theme-Bilder in Hintergrundslidern bleiben ohne automatischen Mediathek-Import im Frontend und im Builder verfügbar.

= 1.3.6 =
* Fix: Das Kommentarfeld und die Eingabefelder bleiben mobil innerhalb der Formularbreite; die Spaltenvorgabe des Textfelds zieht die Seite nicht mehr über den Viewport hinaus und erzeugt keinen rechten Leerraum
* Fix: Bilder und Bildunterschriften in Beitragsinhalten bleiben in mobilen Ansichten innerhalb der Inhaltsbreite; eingefügte Bilder skalieren proportional und externe Bilder erzeugen keine abgeschnittenen Bildflächen mehr
* Fix: Die CSS-Selektorauswahl bietet einen Beitrags-Wrapper und unterscheidet den einmaligen Titel-Wrapper von der H1-Titelüberschrift; der Inspektor markiert auch den Wrapper selbst und eigenes CSS wird korrekt darauf angewendet
* Fix: Slider-Bilder werden nicht mehr auf mindestens 100 Prozent Breite und Höhe gestreckt; gespeicherte Bildgrößen und Zuschnitte bleiben erhalten, einschließlich des horizontalen Zuschnitts im Editor
* Verbesserung: Gruppen nutzen den originalen Preset-Manager mit Standard-Preset-Hinweis, Presetauswahl, Erstellen, Bearbeiten, Löschen, Zurücksetzen und Custom CSS sowie der bestehenden Preset-Speicherung und breakpointabhängigen Auswahl
* Fix: Regionen behalten beim Öffnen des CSS-Editors ihr Einstellungsmenü und lassen sich regulär verlassen
* Fix: Der veraltete Upfront-1.0-Presethinweis entfällt bei Post-Elementen, ohne ausgewählte Presets oder eigenes CSS zurückzusetzen

= 1.3.5 =
* Fix: Der Farbpicker speichert zuletzt verwendete Farben wieder dauerhaft und getrennt je aktivem Theme; neue Farben erscheinen unmittelbar in der Auswahl
* Fix: Doppelte Theme-Farbwerte werden im Farbpicker nur noch als eine Farbkachel dargestellt
* Fix: Der Erklärungsassistent des Upfront Builders ordnet Bestätigungsbutton und „nicht mehr anzeigen“-Checkbox nebeneinander innerhalb des hellblauen Footers an
* Verbesserung: Der statische Schriftkatalog enthält alle 1.775 lokal auf dem PSOURCE-Font-Server verfügbaren Familien und wird bewusst nur per Release-Befehl aktualisiert
* Verbesserung: Der Schriftkatalog zeigt lesbare Familiennamen, Kategorien und verfügbare Gewichte/Kursivschnitte, während die technische Font-Auslieferung weiterhin die lokalen Server-IDs verwendet
* Verbesserung: Verwendete Theme-Schriften werden samt CSS im jeweiligen Child-Theme unter `fonts/upfront-google-fonts` abgelegt und direkt daraus ausgeliefert

= 1.3.4 =
* Fix: Leere oder fehlerhafte responsive Preset-Einträge verursachen beim Öffnen von Post-Data-Elementen, einschließlich Beitragsbildern, keinen JavaScript-Abbruch mehr
* Fix: Beitragsbilder im Editor verwenden beim Größenändern die Höhe ihres Bild-Parts statt der übergeordneten Post-Data-Gruppe; Zuschnitt und Maske bleiben dadurch an der gewählten Containergröße
* Fix: Beitragsbilder im Frontend richten Fit jetzt immer an der Containerbreite aus und verwenden keine gespeicherte Maskenhöhe mehr für die Bildgröße
* Fix: Ein Breakpoint-Wechsel im Editor schließt geöffnete Burger-Menüs vollständig und entfernt Overlay, Positionierung sowie offene Navigationszustände
* Fix: Das visuelle Editor-Grid wird über dem Layout dargestellt und blockiert keine Bearbeitungsinteraktionen mehr

= 1.3.3 =
* Fix: Der Redactor-Linkdialog bewahrt erzeugte href-Attribute und entmaskiert Link-Markup nach dem Speichern wieder als echten Anchor
* Fix: Text-Presets schreiben Absatz-Typografie nicht mehr direkt auf Links; globale Link- und Hover-Presets bestimmen wieder Farbe und Schrift
* Fix: Das Text-Element normalisiert ungültige Überschriften, die ausschließlich Absatzinhalt umschließen, vor der Frontend-Ausgabe
* Verbesserung: Die Link-Werkzeugleiste berechnet ihre Breite einschließlich Außenabständen vollständig

= 1.3.2 =
* Fix: Virtuelle Builder-Seiten können den allgemeinen Upfront-Autostart abschalten, sodass Page Editor und Theme Builder nicht mehr gleichzeitig initialisiert werden
* Fix: Close Upfront und WP Admin erhalten beim Öffnen des Menüs zuverlässig ihre Klick-Handler, navigieren wieder eigenständig und behalten das einheitliche Menüstyling
* Fix: Hilfe & Support verwendet im Upfront-Editor die Upfront-Dokumentation und stellt dem Builder genau einen überschreibbaren, kontextabhängigen Hilfelink bereit
* Fix: Größenänderungen von Slider-Bildern übermitteln Layout- und Storage-Kontext vollständig und werden im richtigen Builder-Layout gespeichert
* Tests: Editor-Menüaktionen, Eventdelegierung und kontextabhängige Hilfe sind durch fokussierte Regressionstests abgedeckt

= 1.3.1 =
* Fix: Beitragsbilder fallen bei veralteten Bildmetadaten auf das aktuell gesetzte WordPress-Beitragsbild zurück
* Fix: Die Aktionen Beenden und Dashboard im Builder-Menü navigieren wieder zuverlässig
* Fix: Das Search-Element registriert sein Frontend-CSS rechtzeitig und zeigt die Suchleiste wieder an
* Fix: Videos aus der Mediengalerie passen sich auf mobilen Ansichten an die verfügbare Breite an
* Fix: Die Upfront-Abhängigkeitsausgabe deregistriert jQuery nicht mehr; Wiki- und ClassicPress-Editor-Skripte erhalten jQuery vor ihrer Ausführung
* Fix: Der dynamische Abruf von ClassicPress-Kernskripten verwendet die globale Script-Registry und erzeugt bei leeren optionalen Abhängigkeiten keinen Serverfehler
* Verbesserung: Der Code-Element-Editor markiert nicht geschlossene und falsch verschachtelte HTML-Tags direkt in Ace und verhindert das Speichern ungültigen Markups
* Neu: Das Code-Element kann HTML, CSS und JavaScript als neuen CodePen exportieren und zuvor exportierte öffentliche Pens wieder in die drei Editor-Tabs importieren
* Neu: Code-Elemente lassen sich als benannte Vorlagen im aktiven Theme speichern, im CodePen-Styleguide verwalten und bei Bedarf bewusst als neuer eigener CodePen exportieren

= 1.3.0 =
*Fix Bug in the Caching Loop - THANKS Guido07111975!
*Fix: Regionen akzeptieren wieder CSS Regeln
*Full Width Grid wegen Problemen vorerst deaktivert, benötigt doch mehr Integrationsarbeit

= 1.2.9 =
* Neu: Regionen und ihre Grid-Inhalte starten standardmäßig mit 100 Prozent Breite; jede Region kann Regionstyp und Grid-Breite weiterhin unabhängig überschreiben
* Fix: Fullwidth-Grids berechnen ihre Spalten aus der tatsächlich gerenderten Breite und werden nicht mehr durch feste Spalten- oder Maximalbreiten aus den Theme-Einstellungen begrenzt
* Fix: Auto-Snap, responsive Wrapper und Spacer verwenden im Fullwidth-Modus dieselbe dynamische Spaltenbreite
* Verbesserung: In den Element-Einstellungen bleibt immer nur ein Akkordeon-Panel geöffnet; ungespeicherte Feldwerte bleiben beim Panelwechsel erhalten
* Fix: Die Ausrichtung Links, Mitte oder Rechts positioniert den Burger-Button korrekt und wird nicht mehr durch den Editor-Hover überschrieben
* Verbesserung: Navigationstext verwendet standardmäßig ein gut lesbares Dunkelgrau; das Burger-Menü erhält dazu einen hellen Standardhintergrund
* Fix: Button-Hover-Animationen verwenden im Editor und im ausgelieferten Theme konsistente Standardwerte; ältere Easing-Werte und Dezimalkommas werden kompatibel normalisiert
* Fix: Link-, Farb-, Icon- und Format-Panels bewahren vollständige Textmarkierungen; bestätigte Aktionen werden auf den gesamten ausgewählten Bereich angewendet
* Fix: Fehlerhaftes älteres Text-HTML wird ohne DOMDocument-Warnungen tolerant verarbeitet
* Fix: Bildabmessungen mit nichtnumerischen Werten wie auto verursachen unter PHP 8 keinen TypeError mehr
* Tests: Die dynamische Fullwidth-Spaltenberechnung und ihre Verwendung im Grid-Editor sind durch einen fokussierten Regressionstest abgedeckt

= 1.2.8 =
* Neu: CodePen-Styles werden wieder allein über ihre öffentliche Pen-URL erkannt; ein browserseitiger Result-Transport umgeht blockierte Direktabrufe und die validierte Vorschau wird ohne fremde Warnbanner lokal dargestellt
* Fix: CodePen-Importe schreiben Farben, Schriften und Typografie in die settings.php des aktiven Child-Themes und synchronisieren nur bereits vorhandene Datenbank-Overrides
* Fix: Die Theme-Palette bleibt indexstabil auf genau zehn Slots ufc0 bis ufc9 begrenzt, bewahrt doppelte Farbwerte und zeigt keine zusätzlichen zuletzt verwendeten Farben mehr an
* Fix: Der Redactor-Linkdialog sichert markierten Text vor dem Fokuswechsel, erzeugt den Anchor direkt und bewahrt dessen href beim Schließen sowie beim Ausblenden temporärer Besuchs-Icons
* Fix: Der Textfarbwähler formatiert eine Auswahl nur einmal und reagiert dadurch im Textbearbeitungsmodus wieder zuverlässig
* Fix: Die Dashboard-Werkzeuge zum Leeren des Upfront-Caches und Zurücksetzen auf Theme-Defaults verwenden wieder die konsistente Administratorberechtigung
* Fix: Pako registriert sich als benanntes AMD-Modul und verursacht bei parallelem RequireJS-Laden keinen Mismatched-anonymous-define-Fehler mehr
* Tests: CodePen-Import, Child-Theme-Persistenz, zehn Themefarbslots, Pako-AMD und Redactor-Links sind durch fokussierte Regressionstests abgedeckt

= 1.2.7 =
* Sicherheit: HTTPS- und Same-Origin-URLs werden robust normalisiert; lokale Font-Caches ersetzen auch veraltete absolute HTTP-Upload-URLs zuverlässig
* Datenschutz: Das YouTube-Element validiert freizugebende Embed- und Vorschaubild-URLs strikt und lädt ausschließlich erlaubte HTTPS-Ressourcen von YouTube No-Cookie
* Tests: URL-Härtung und verzögertes Laden des YouTube-Elements sind durch PHP- und JavaScript-Tests abgedeckt
* Modernisierung: Die modernen Drag-, Resize-, Sortier-, Slider- und Datepicker-Adapter verwenden aktuelle jQuery-APIs und stellen Drag-Vorschau sowie Zielumriss zuverlässig dar
* Fix: Hilfe & Support bleibt direkt im Editormenü verfügbar; ältere Upfront-Builder-Versionen können das weiterhin erwartete command-help-Modul wieder laden
* Fix: Navigations- und Redactor-Editoren lösen Blur-Ereignisse jQuery-3-kompatibel aus und verarbeiten leere Editorinhalte ohne Typfehler; die Linkbox bewahrt markierten Text, zeigt keine undefined-URL mehr und berechnet ihre Breite vollständig
* Fix: Visuelle Hinweise für den unteren Elementabstand akzeptieren Backbone-Eventoptionen, ohne den Upfront-Editor mit "$el.find is not a function" abzubrechen
* Verbesserung: Tabs und Accordion-Panels besitzen wieder direkt erreichbare Plus-Schaltflächen; die Tab-Schaltfläche liegt ARIA-konform außerhalb der Tablist

= 1.2.6 =
* Modernisierung: Die verbliebenen jQuery-UI-Skripte wurden aus dem Editor-Boot entfernt und durch explizit geladene moderne Adapter ersetzt
* Fix: Datepicker-, Drag-, Sortier- und Größenänderungsfunktionen stehen durch direkte RequireJS-Abhängigkeiten zuverlässig vor ihrer ersten Verwendung bereit
* Fix: Die jeweils letzte Region erhält an ihrer Oberkante einen erreichbaren Griff zur vertikalen Größenänderung; der Griff folgt automatisch neu hinzugefügten oder entfernten Regionen
* Neu: Das YouTube-Element bietet optional eine eigene Zwei-Klick-Freigabe und ordnet sich vorrangigen YouTube-Entscheidungen von PS-DSGVO unter
* Datenschutz: YouTube-Player verwenden den No-Cookie-Endpunkt; bei aktiver Sperre werden auch Vorschaubilder erst nach Zustimmung geladen und ein Noscript-Link angeboten

= 1.2.5 =
* Fix: RequireJS ordnet anonyme AMD-Module auch bei parallelem Laden zuverlässig dem aufrufenden Skript zu; Pako und direkt verwendete Editor-Abhängigkeiten verunreinigen die Modulwarteschlange nicht mehr
* Fix: Globale Theme-Farbreferenzen wie ufc0 und ufc1 bleiben gespeichert und werden für Regionshintergründe erst bei der CSS-Ausgabe in ihre aktuellen Farbwerte aufgelöst
* Neu: Regionsinhalte können unabhängig vom Regionshintergrund explizit auf 100 Prozent Grid-Breite gestellt werden
* Neu: Webfonts werden serverseitig geladen, unter wp-content/uploads/upfront-fonts zwischengespeichert und anschließend ausschließlich same-origin mit font-display: swap ausgeliefert
* Fix: Der CSS-Editor verarbeitet ACE-Inhalte nullsicher als Text und stürzt beim Einfügen von Selektoren nicht mehr an innerText.split ab
* Fix: UI/Sprites funktioniert auch mit einem leeren ui-Ordner des aktiven Themes; erste Uploads, lokale Bildmetadaten und kontrollierte Speicherfehler werden korrekt verarbeitet
* Fix: Der en_US-Sprachkatalog ist mit den aktuellen deutschen Quellstrings synchronisiert und stellt den Builder bei englischer Website-Sprache vollständig auf Englisch dar
* Modernisierung: Slider, Größenänderung und Dateiupload verwenden Array.isArray statt des entfernten jQuery-Helfers $.isArray
* Verbesserung: Schalter in den Regionseinstellungen stehen sauber untereinander und ihre Beschriftungen werden einheitlich rechts daneben dargestellt
* Fix: Ungültige Bildeditor-CSS-Werte, fehlende Deklarationstrennung und die text-size-adjust-Kompatibilitätswarnung wurden behoben; veraltete IE-CSS-Hacks und tote Regeln wurden entfernt

= 1.2.4 =
* Fix: Virtuelle Builder-Seiten laden WP_Screen im Frontend wieder versionskompatibel und verursachen keinen PHP-Fatal-Error mehr
* Fix: WordPress-Backbone kollidiert bei verzögerter Skriptausführung nicht mehr mit RequireJS und vertauscht keine Editor-Module mehr

= 1.2.3 =
* Neu: CodePen-Styleguides enthalten einen versionierten Upfront-Datensatz und lassen sich über ihre öffentliche Pen-URL prüfen
* Neu: Aktiver Theme-Style und zu importierender CodePen-Style werden mit Farben, Schriften und Typografie direkt verglichen
* Neu: Geprüfte Farben, Schriften und Typografie lassen sich einzeln auswählen und bewusst in das aktive Upfront-Theme übernehmen
* Neu: CodePens werden vor dem Import als gerenderte HTML-, CSS- und JavaScript-Vorschau angezeigt
* Neu: Eine Galerie für hilfreiche CodePens ergänzt Links zur externen Collection und zur Einreichung eigener Pens

= 1.2.2 =
* Incomplete string escaping or encoding an mehreren Stellen behoben
* Fix: Von Plugins in Archiv-Queries injizierte virtuelle Seiten werden wieder als Einzelseiten erkannt und mit ihrem tatsächlichen Inhalt gerendert
* Fix: PS-Jobboard-Expertenseiten verwenden wieder das passende Single-Layout statt der generischen Beitragsliste
* Fix: URL-Felder in Bild-Linkmasken behalten den Eingabefokus und die Zielauswahl zeigt ihre Beschriftungen vollständig an
* Fix: Fußleisten, Suchfelder und Seitennavigationen in Auswahl- und Medien-Popups werden wieder vollständig dargestellt
* Fix: Aktive Untertabs werden beim Öffnen von Sidebar-Akkordeons sofort mit ihrem Inhalt dargestellt
* Verbesserung: Farbwähler bleiben vollständig geöffnet und globale Regionen sowie Lightboxes lassen sich im Manager umbenennen oder löschen
* Modernisierung: Suche und Social verwenden die zentrale Element-Settings-Sidebar; Social nutzt lokale moderne SVG-Icons ohne externe Widgets oder Zähler-APIs

= 1.2.1 =
* Fix: Editor-Skripte werden im Frontend nur noch bei aktivem Upfront-Builder geladen
* Fix: Unnötige upfront_data-AJAX-Aufrufe und dadurch verursachte 500-Fehler auf normalen Liveseiten verhindert
* Fix: Virtuelle Editorseiten können die No-Build-Core-Abhängigkeiten ohne editmode-Parameter laden und im gewünschten Modus starten
* Fix: Der veraltete WPMUDEV-Dashboard-Fallback für Snapshot verursacht keinen PHP-Fatal-Error mehr
* Fix: Eingabefelder im Dialog zum Hinzufügen von Regionen lassen sich wieder zuverlässig fokussieren und bedienen
* Fix: Der Region-Dialog liegt über konkurrierenden Overlays und übernimmt Pointer-Ereignisse korrekt

= 1.2.0 =
* Virtuelle Seiten (zB BuddyPress Seiten) werden wieder korrekt ausgegeben

= 1.1.9 =
* Fix: Neue Menünamen lassen sich im Navigationselement wieder zuverlässig eingeben
* Fix: Eingabefelder und interaktive Steuerelemente lösen beim Bearbeiten kein Modul-Dragging mehr aus
* Fix: Textcursor und Fokusrahmen im Feld für neue Menünamen sind wieder deutlich sichtbar

= 1.1.8 =
* Fix: Add-Region-Modal im Builder ist wieder vollständig anklickbar (kein blockierendes Overlay mehr)
* Fix: Drag-/Mousedown-Konflikt im Inline-Modal behoben, sodass Inputs, Radios und Selects zuverlässig fokussiert werden
* Fix: Eingabe-Cursor (Caret) in Textfeldern des Add-Region-Dialogs blinkt wieder sichtbar an der korrekten Position
* Fix: Textauswahl im Add-Region-Dialog bleibt trotz upfront-no-select-Regeln wieder möglich

= 1.1.7 =
* Fix: Breakpoint-Preset-Daten akzeptieren Arrays und Objekte und verhindern PHP-Fatal-Errors
* Fix: Navigation verarbeitet fehlende Breakpoint- und Preset-Daten ohne PHP-Deprecation
* Fix: RequireJS-URL-Pfade werden auch bei Root-Installationen ohne preg_quote-Deprecation verarbeitet
* Fix: Virtuelle Builder-Seiten erzeugen ohne globalen Beitrag keine Kommentar-Feed-Warnung mehr
* Modernisierung: jQuery Effects Core und Slide durch performante Vanilla-JavaScript-Animationen mit Reduced-Motion-Unterstützung ersetzt

= 1.1.6 =
* Fix: Textauswahl im Editor bleibt beim Markieren/Bearbeiten stabiler erhalten
* Fix: Textfarben-/Teilselektionsverhalten im Editor ueberarbeitet
* Fix: Google-Maps-Skripte laden ohne API-Key nicht mehr und erzeugen keine NoApiKeys-Warnung
* Fix: Themebild-Importdialog merkt ignorierte fehlende Bilder pro Layout und zeigt sie nicht erneut an
* Neu: Ace-Editor wird lokal aus dem Theme geladen (keine CDN-Abhaengigkeit mehr)
* Neu: Externe Avatare sind im Upfront-Dashboard unter Allgemein als Option schaltbar
* Fix: Avatar-Darstellung nutzt standardmaessig lokale Platzhalterbilder statt externer Gravatar-Requests
* Modernisierung: Weitere jQuery- und Backbone-Altlasten im Editor-/Element-Code bereinigt
* Modernisierung: Event-Handling in mehreren Views/Commands auf listenTo/on/off umgestellt

= 1.1.5 =
* Fix: Upfront AJAX 500 beim Verlinkungsdialog (Walker-Signatur aktualisiert)
* Fix: Floating-Region-Settings ($el-Guard in Sticky-Option)
* Neu: Social-Element wieder im Editor sichtbar und draggable
* Modernisierung: Google+ im Social-Element vollständig durch Instagram ersetzt

= 1.1.4 =
* Verbesserte Doppelklick-Interaktion für die Textbearbeitung
* Aktualisierte Titelattribute auf Deutsch


= 1.1.3 =
* Fix: Gruppierungseditor
* Fix: Speichern von neuen Regionen im Builder
* Jquery und PhP Modernisierungen
* Editor UI Anpassungen

= 1.1.2 =
* Fix: Bilder werden korrekt gespeichert
* Ladeproblem mit einigen Widgets behoben
* Mehr und besseres Deutsch

= 1.1.1 =
* Fix: Colorpicker zeigt die Picker wieder korrekt
* Mehr und besseres Deutsch

= 1.1.0 =

* Veröffentlicht unter PSOURCE

== Unterstützen ==

Unterstütze PSOURCE: https://psource.eimen.net/spendenaktionen/psource-unterstuetzen/