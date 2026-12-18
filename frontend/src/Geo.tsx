import { useEffect, useRef, useState, type ReactNode } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./geo.css";

export type Site = {
  id: string;
  name: string;
  zone?: string;
  lat?: number;
  lng?: number;
};
type Position = [number, number];
const pin = (s: Site): Position => [s.lat!, s.lng!];
const mapped = (s: Site) => Number.isFinite(s.lat) && Number.isFinite(s.lng);
export function GeoMap({
  sites,
  route = [],
  pick,
  value,
  onSelect,
}: {
  sites: Site[];
  route?: string[];
  pick?: (pos: Position) => void;
  value?: Position;
  onSelect?: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const latest = useRef({ pick, onSelect });
  latest.current = { pick, onSelect };
  const [failed, setFailed] = useState(false);
  const markers = sites.filter(mapped);
  const line = route.flatMap((id) =>
    markers.filter((s) => s.id === id).map(pin),
  );
  const signature = JSON.stringify([markers, line, value]);
  useEffect(() => {
    const m = L.map(el.current!, {
      scrollWheelZoom: false,
      worldCopyJump: true,
      zoomControl: true,
      preferCanvas: true,
    }).setView([28.6139, 77.209], 11);
    map.current = m;
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      },
    ).addTo(m);
    tiles.on("tileerror", () => setFailed(true));
    m.on("click", (e) =>
      latest.current.pick?.([e.latlng.lat, e.latlng.wrap().lng]),
    );
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current!);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const m = map.current!;
    const group = L.layerGroup().addTo(m);
    for (const s of markers) {
      const node = document.createElement("span");
      node.textContent = s.id + " · " + s.name;
      const marker = L.marker(pin(s), {
        title: s.name,
        icon: L.divIcon({
          className: "siteTag " + (s.id.startsWith("P") ? "pickup" : "drop"),
          html: s.id.replace(/[^PS0-9]/g, ""),
          iconSize: [40, 32],
          iconAnchor: [20, 32],
        }),
      })
        .bindTooltip(node)
        .addTo(group);
      marker.on("click", () => latest.current.onSelect?.(s.id));
    }
    if (line.length >= 2)
      L.polyline(line, { color: "#ae4410", dashArray: "7 7", weight: 4 }).addTo(
        group,
      );
    if (value) {
      L.circleMarker(value, {
        radius: 10,
        color: "#fff",
        fillColor: "#a73b0c",
        fillOpacity: 1,
      }).addTo(group);
      m.setView(value, Math.max(m.getZoom(), 15), { animate: false });
    } else if (markers.length)
      m.fitBounds(line.length ? line : markers.map(pin), {
        padding: [44, 44],
        maxZoom: 15,
        animate: false,
      });
    return () => {
      group.remove();
    };
  }, [signature]);
  const directions =
    line.length >= 2 && line.length === route.length
      ? new URLSearchParams({
          api: "1",
          origin: line[0].join(","),
          destination: line[line.length - 1].join(","),
          travelmode: "driving",
          ...(line.length > 2
            ? {
                waypoints: line
                  .slice(1, -1)
                  .map((v) => v.join(","))
                  .join("|"),
              }
            : {}),
        })
      : null;
  return (
    <div className="geoWrap">
      <div
        className="geo"
        ref={el}
        aria-label={pick ? "Choose site location" : "Registered sites map"}
      />
      {failed && (
        <small role="status">
          Some map tiles are unavailable. Verify coordinates before saving.
        </small>
      )}
      {directions && (
        <>
          <p>
            Dashed line · Direct distance estimate, without road or traffic
            data.
          </p>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={"https://www.google.com/maps/dir/?" + directions}
          >
            Check directions in Google Maps ↗
          </a>
        </>
      )}
    </div>
  );
}

export default function SiteRegistry({
  sites,
  shelter,
  action,
  demo,
}: {
  sites: Site[];
  shelter: boolean;
  action: (
    label: string,
    path: string,
    body: Record<string, string | number>,
  ) => ReactNode;
  demo: boolean;
}) {
  const [open, toggle] = useState(false),
    [name, setName] = useState(""),
    [zone, setZone] = useState(""),
    [lat, setLat] = useState(""),
    [lng, setLng] = useState(""),
    [message, say] = useState("");
  const title = shelter ? "shelter" : "collection point";
  const coords: Position | undefined =
    lat.trim() &&
    lng.trim() &&
    Math.abs(+lat) <= 85 &&
    Math.abs(+lng) <= 180 &&
    (+lat || +lng)
      ? [+lat, +lng]
      : undefined;
  function choose([a, b]: Position) {
    setLat(a.toFixed(6));
    setLng(b.toFixed(6));
    say("");
  }
  function locate() {
    if (!navigator.geolocation)
      return say("Location unavailable. Drop a pin or type coordinates.");
    say("Locating…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        choose([p.coords.latitude, p.coords.longitude]);
        say(
          "Accuracy about " +
            Math.round(p.coords.accuracy) +
            " m. Check the pin before saving.",
        );
      },
      () => say("Location unavailable. Drop a pin or type coordinates."),
      { enableHighAccuracy: true, timeout: 9000 },
    );
  }
  return (
    <article className="box registry">
      <div className="boxTitle">
        <h3>{shelter ? "Shelter locations" : "Collection locations"}</h3>
        <button
          className="btn small"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? "Close map" : "Add " + title + " on map"}
        </button>
      </div>
      {open && (
        <>
          <p>
            Tap the map or enter decimal coordinates for the public entrance.{" "}
            {demo
              ? "This demo is shared. Use example locations only."
              : "Use only approved public sites."}{" "}
            Map tiles load from OpenStreetMap.
          </p>
          <div className="siteFields">
            <label>
              Site name
              <input
                maxLength={60}
                placeholder="Public entrance"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Area or district
              <input
                maxLength={40}
                placeholder="New Delhi"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              />
            </label>
            <label>
              Latitude
              <input
                type="number"
                step="any"
                min="-85"
                max="85"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
            </label>
            <label>
              Longitude
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </label>
          </div>
          <GeoMap sites={sites} pick={choose} value={coords} />
          <p role="status">
            {message ||
              (!coords
                ? "Choose a valid location."
                : "Verify the pin. The training window lasts two hours.")}
          </p>
          <div className="actions">
            <button className="btn outline" onClick={locate}>
              Use my location
            </button>
            {coords &&
              name.trim().length >= 2 &&
              zone.trim().length >= 2 &&
              action("Save " + title, shelter ? "shelters" : "mapped-points", {
                name: name.trim(),
                zone: zone.trim(),
                lat: coords[0],
                lng: coords[1],
              })}
          </div>
        </>
      )}
      {sites
        .filter((s) => mapped(s) && s.id.startsWith(shelter ? "S" : "P"))
        .map((s) => (
          <div className="line" key={s.id}>
            <strong>
              {s.id} · {s.name}
            </strong>
            <small>
              {s.zone} · {s.lat}, {s.lng}
            </small>
            {!(
              import.meta.env.MODE === "aws" ||
              import.meta.env.VITE_API_MODE === "aws"
            ) && demo ? (
              <button
                className="goRole"
                onClick={() => {
                  sessionStorage.actor = s.id;
                  location.assign(shelter ? "/needs" : "/point");
                }}
              >
                Manage {s.id} →
              </button>
            ) : (
              <small>Invite staff from Overview</small>
            )}
          </div>
        ))}
    </article>
  );
}
