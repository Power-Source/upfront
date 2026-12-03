# Social-Element

Das Social-Element stellt Profil-Links und Teilen-Schaltflächen bereit. Neue Elemente starten mit **Profil-Links**; Fediverse-Dienste stehen in der Auswahl zuerst.

## Profil-Links

1. Füge das Element **Social** im Upfront-Editor hinzu.
2. Öffne die Element-Einstellungen und wähle **Profil-Links**.
3. Aktiviere die gewünschten Dienste und trage jeweils die Profil-URL ein.

Mastodon, PeerTube, Pixelfed und Bluesky stehen am Anfang der Liste. Weitere Dienste bleiben verfügbar, werden aber nicht automatisch aktiviert. Es werden keine API-Schlüssel benötigt und keine Inhalte der Netzwerke eingebettet.

## Teilen

Wähle **Teilen**, um Schaltflächen für unterstützte Dienste einzurichten. Mastodon benötigt zusätzlich die HTTPS-Adresse der gewünschten Instanz, zum Beispiel `https://mastodon.social`. Die Instanz ist frei konfigurierbar; beim Aufruf der Schaltfläche wird die Teilen-Seite dieser Instanz geöffnet.

Ungültige oder nicht-HTTPS-Instanzadressen erzeugen keinen Mastodon-Teilen-Link. Bereits gespeicherte Elemente behalten ihren bisherigen Modus und ihre Dienst-Auswahl.

## Darstellung und CSS

Im Tab **Darstellung** kannst du Vorlagen mit eigenen Farben, Rahmen und abgerundeten Ecken für die Social-Links speichern. Größe und Grundform der Schaltflächen bleiben zusätzlich in den Element-Einstellungen verfügbar. Der CSS-Editor bietet Selektoren für den Container, einzelne Social-Links, Symbole und den Leerzustand.

## Community-Karte (ehemalige Like Box)

Die frühere Facebook-Like-Box ist durch eine lokale Community-Karte ersetzt. Sie lädt keine Facebook-Inhalte und bindet keine externen Plattformen ein. Auch bereits gespeicherte Like-Boxen werden als Community-Karte dargestellt.

In den Einstellungen kannst du Überschrift und Kurzbeschreibung anpassen sowie HTTPS-Links zu Mastodon, PeerTube, Pixelfed, Bluesky und einer eigenen Community hinterlegen. Die Links werden erst beim Anklicken geöffnet.

Für die Community-Karte gibt es ebenfalls einen Tab **Darstellung** mit Vorlagen für Kartenfarben, Rahmen und Ecken. Im CSS-Editor sind Karte, Überschrift, Beschreibung, Linkliste, einzelne Links und der Hinweis bei fehlenden Links auswählbar.
