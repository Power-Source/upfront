# Karten-Element im Upfront-Editor

Das Karten-Element nutzt MapLibre GL JS aus dem Theme-Bundle. Kartenkacheln werden vom gewählten Anbieter geladen; Google Maps wird nicht verwendet.

## Kartenanbieter und Standort

Den Kartenanbieter wählst du in den Upfront-Einstellungen unter **Kartenanbieter**:

- **OpenFreeMap** funktioniert ohne API-Schlüssel. Koordinaten kannst du im Format `Breitengrad, Längengrad` eingeben, zum Beispiel `52.0, 9.0`.
- Für die Suche nach einer Adresse wählst du **Geoapify** oder **MapTiler** und hinterlegst den jeweiligen API-Schlüssel. OpenFreeMap bietet keine Adresssuche.

Wenn das Standortfeld meldet, dass nur Koordinaten akzeptiert werden, ist OpenFreeMap als Anbieter aktiv. Die Karte selbst funktioniert dabei weiterhin.

Ohne Geocoding-Schlüssel kannst du die Karte außerdem per Rechtsklick zentrieren oder deinen aktuellen Standort verwenden, sofern der Browser Standortzugriff erlaubt.

![Auswahl des Kartenanbieters in den Upfront-Einstellungen](map-provider-settings.png)

## Einstellungen im Editor

1. Ziehe **Map** aus der Elementleiste auf die gewünschte Seite.
2. Klicke auf die Karte, um das Element auszuwählen. Die Element-Steuerleiste erscheint; öffne dort **Einstellungen**.
3. In der Seitenleiste kannst du den Standort, Zoomstufe, Kartenstil, Kartensteuerelemente, Verschiebbarkeit und Marker-Sichtbarkeit anpassen. Unter **Benutzerdefiniertes CSS** bearbeitest du die CSS-Selektoren des Elements.

![Karten-Element mit geöffneter Einstellungs-Seitenleiste](map-editor-settings.png)

## Marker und Popup-Texte

- Rechtsklick auf die Karte öffnet **Karte hier zentrieren** und **Marker hinzufügen**.
- Ein Klick auf einen Marker öffnet sein Popup. Den Popup-Text kannst du direkt im Popup bearbeiten.
- Rechtsklick auf einen Marker öffnet **Marker entfernen** und **Symbol ändern**. Neben den eingebauten Symbolen kannst du eine PNG-URL verwenden.

![Marker-Popup im Karten-Element](map-marker-popup.png)

## Hinweise

Für Kartenkacheln ist eine Verbindung zum gewählten Kartenanbieter erforderlich. OpenFreeMap benötigt keinen Schlüssel, aber die Adresssuche wird nur mit einem konfigurierten Geoapify- oder MapTiler-Schlüssel angeboten.
