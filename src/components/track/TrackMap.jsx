import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * Live delivery map (OpenStreetMap tiles, no API key needed).
 * Shows the store, the delivery address, the road route when the backend has one, and the rider.
 *
 * Props: store / destination / rider are { lat, lng } (rider may be null), route is a GeoJSON MultiLineString.
 */
const pin = (cls, label) => L.divIcon({ className: "", html: `<div class="fm-pin ${cls}"><span>${label}</span></div>`, iconSize: [38, 38], iconAnchor: [19, 38] });

const ICONS = { store: pin("fm-pin-store", "S"), home: pin("fm-pin-home", "H"), rider: pin("fm-pin-rider", "R") };
const at = (p) => [p.lat, p.lng];

export default function TrackMap({ store, destination, rider, route, className = "h-72 w-full sm:h-96" }) {
  const box = useRef(null);
  const map = useRef(null);
  const layers = useRef({});

  // create the map once
  useEffect(() => {
    map.current = L.map(box.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([30.3753, 69.3451], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map.current);
    layers.current.group = L.featureGroup().addTo(map.current);
    return () => {
      map.current?.remove();
      map.current = null;
      layers.current = {};
    };
  }, []);

  // keep the markers and the route in step with the data, and fit them all in view
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const { group } = layers.current;
    group.clearLayers();
    layers.current.rider = null;

    let line = [];
    if (route?.coordinates?.length) line = route.coordinates.flatMap((part) => part.map(([lng, lat]) => [lat, lng]));
    else if (store && destination) line = [at(store), at(destination)];
    if (line.length > 1) L.polyline(line, { color: "#0f766e", weight: 5, opacity: 0.85, dashArray: route ? undefined : "8 8" }).addTo(group);

    if (store) L.marker(at(store), { icon: ICONS.store, title: "Store" }).addTo(group);
    if (destination) L.marker(at(destination), { icon: ICONS.home, title: "Delivery address" }).addTo(group);

    if (group.getLayers().length) m.fitBounds(group.getBounds().pad(0.25), { maxZoom: 16 });
    // the box can change size while the page settles
    setTimeout(() => m.invalidateSize(), 0);
  }, [store, destination, route]);

  // the rider moves on every GPS update: move the marker only, do not re-fit the view
  useEffect(() => {
    const { group, rider: marker } = layers.current;
    if (!group) return;
    if (!rider) {
      marker?.remove();
      layers.current.rider = null;
    } else if (marker) marker.setLatLng(at(rider));
    else layers.current.rider = L.marker(at(rider), { icon: ICONS.rider, title: "Rider", zIndexOffset: 500 }).addTo(group);
  }, [rider, store, destination, route]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <div ref={box} className={className} role="img" aria-label="Delivery map" />
      <ul className="pointer-events-none absolute bottom-2 left-2 z-[500] flex gap-2 rounded-full bg-card/95 px-3 py-1.5 text-[11px] font-bold text-ink shadow-card">
        <li>S Store</li>
        <li>H Home</li>
        <li>R Rider</li>
      </ul>
    </div>
  );
}
