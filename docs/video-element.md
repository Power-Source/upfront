# Video-Element

Das Video-Element bevorzugt Videos aus der eigenen Mediathek. YouTube und Vimeo stehen als externe Quellen zur Verfügung.

## Eigenes Video verwenden

1. Füge im Upfront-Editor das Element **Video** hinzu.
2. Öffne **Einstellungen** und lasse **Eigene Mediathek** als Videoquelle ausgewählt.
3. Wähle ein Video aus der Mediathek oder nutze **Video hochladen**.
4. Wähle unter **Wiedergabe** zwischen **Im Element** und **Vollbild-Overlay**.

Fehlt ein Video, zeigt das Element einen Hinweis und im Editor eine Upload-Schaltfläche. Das Element verwendet die lokale Videodatei und – falls vorhanden – das in der Mediathek gespeicherte Vorschaubild. Die Overlay-Wiedergabe startet erst nach einem Klick. Der Video-Player lädt die Datei nicht vorab.

## Externe Videoquellen

Wähle unter **Videoquelle** YouTube oder Vimeo und gib die Video-URL ein. Unterstützt werden HTTPS-Video-, Kurz- und Einbettungslinks der ausgewählten Plattform. Ungültige URLs werden im Editor abgelehnt; beim Rendern werden sie nicht eingebettet.

Bei neuen Elementen ist **Externe Videos erst nach ausdrücklicher Zustimmung laden** aktiviert. Erst nach Klick auf die Freigabe werden externe Inhalte geladen. Die Zustimmung gilt ein Jahr und wird getrennt für YouTube und Vimeo gespeichert. Die Datenschutzintegration des PS-DSGVO-Plugins wird zusätzlich berücksichtigt, wenn sie aktiv ist.

Bei externen Videos kann unter **Darstellung** zwischen Inline-Wiedergabe und Vollbild-Overlay gewählt werden. Das Overlay öffnet erst nach einem Klick; eine erforderliche Zustimmung wird darin vor dem Laden des Videos abgefragt. Für externe Anbieter stehen außerdem Autoplay, Schleife und die Vollbildfreigabe zur Verfügung.

Bereits vorhandene YouTube-Elemente bleiben erhalten. Gespeicherte Video-URLs werden auf unterstützte Plattformen geprüft, bevor ein Embed erzeugt wird.

## Vorlagen und eigenes CSS

Im Tab **Darstellung** kannst du Vorlagen mit eigenen Hintergrund- und Textfarben sowie Rahmen und abgerundeten Ecken anlegen. Die Vorlagen wirken auf den Video-Bereich und die Video-Thumbnails. Für einzelne Bestandteile gibt es im CSS-Editor eigene Selektoren, unter anderem für Player, Datenschutz-Hinweis, Play-Schaltflächen, Thumbnails und Videotitel.
