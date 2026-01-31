import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";

/* ================= UTILS ================= */
function getLatLngs(geometry) {
  const result = [];
  const walk = (c) =>
    typeof c[0] === "number"
      ? result.push([c[1], c[0]])
      : c.forEach(walk);
  walk(geometry.coordinates);
  return result;
}

function acNameToFile(acName) {
  return `Villages_in_${acName.replace(/\s+/g, "_")}.geojson`;
}

/* ================= COMPONENT ================= */
export default function ACDetailModal({ activeAC, acFeature, onClose }) {
  const [villageData, setVillageData] = useState(null);
  const [error, setError] = useState(null);
  const [showVillageLabels, setShowVillageLabels] = useState(false);

  /* -------- Load village GeoJSON -------- */
  useEffect(() => {
    if (!activeAC?.acName) return;

    const file = acNameToFile(activeAC.acName);
    const pcFolder = activeAC.pcName.toUpperCase().replace(/\s+/g, "_");

    fetch(`/geojson/${pcFolder}/${file}`)
      .then((r) => {
        if (!r.ok) throw new Error("Village file not found");
        return r.json();
      })
      .then((data) => {
        setVillageData(data);
        setError(null);
      })
      .catch(() => {
        setVillageData(null);
        setError("Village data not available");
      });
  }, [activeAC]);

  const acLatLngs = getLatLngs(acFeature.geometry);
  const villageLatLngs =
    villageData?.features.flatMap((v) => getLatLngs(v.geometry)) || [];

  /* -------- Village interaction -------- */
  function onEachVillage(feature, layer) {
    const name = feature.properties?.vilnam_soi || "Unknown Village";

    layer.bindTooltip(name, {
      permanent: showVillageLabels,
      direction: "center",
      className: "village-tooltip",
    });

    layer.on("click", () => {
      console.log("Village clicked:", name, feature.properties);
      // future: open village detail panel / zoom
    });
  }

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        {/* ===== HEADER ===== */}
        <div style={headerStyle}>
          <h2>{activeAC.acName}</h2>
          <button onClick={onClose} style={closeBtn}>✕</button>
        </div>

        {/* ===== INFO ===== */}
        <p><strong>Parliamentary:</strong> {activeAC.pcName}</p>
        <p><strong>Total Villages:</strong> {villageData?.features.length || 0}</p>
        {error && <p style={{ color: "red" }}>{error}</p>}

        {/* ===== MAP ===== */}
        <MapContainer
          style={{ flex: 1, width: "100%" }}
          bounds={[...acLatLngs, ...villageLatLngs]}
          scrollWheelZoom
          zoomControl={false}
           boxZoom={false}  
          whenCreated={(map) => {
            map.on("zoomend", () => {
              setShowVillageLabels(map.getZoom() >= 13);
            });
          }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {/* Assembly Boundary */}
          <GeoJSON
            data={acFeature}
            style={{
              color: "#1e40af",
              fillColor: "#3b82f6",
              fillOpacity: 0.2,
              weight: 2,
            }}
          />

          {/* Villages */}
          {villageData && (
            <GeoJSON
              data={villageData}
              onEachFeature={onEachVillage}
              style={{
                color: "#991b1b",
                fillColor: "#f87171",
                fillOpacity: 0.55,
                weight: 1,
              }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const overlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.45)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
};

const modalStyle = {
  background: "#fff",
  width: "75vw",
  maxWidth: "1000px",
  height: "85vh",
  borderRadius: "12px",
  padding: "16px",
  display: "flex",
  flexDirection: "column",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const closeBtn = {
  fontSize: "18px",
  border: "none",
  background: "transparent",
  cursor: "pointer",
};
