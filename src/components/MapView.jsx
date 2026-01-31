import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMapEvents } from "react-leaflet";
import ACDetailModal from "./ACDetailModal";
/* ================= ZOOM TRACKER ================= */
function ZoomTracker({ setZoom }) {
  useMapEvents({
    zoomend: (e) => setZoom(e.target.getZoom()),
  });
  return null;
}

/* ================= STYLES ================= */
const parliamentStyle = (zoom) => ({
  fillColor: zoom >= 9 ? "transparent" : "#4f46e5",
  fillOpacity: zoom >= 9 ? 0 : 0.5,
  color: "#1e1b4b",
  weight: zoom >= 9 ? 2 : 1,
});

const assemblyStyle = {
  fillColor: "#16a34a",
  fillOpacity: 0.35,
  color: "#064e3b",
  weight: 1,
};

export default function MapView() {
  const [zoom, setZoom] = useState(7);
  const [selected, setSelected] = useState(null);

  const [parliamentData, setParliamentData] = useState(null);
  const [assemblyData, setAssemblyData] = useState(null);

  const [activeAC, setActiveAC] = useState(null);
  const [acFeature, setACFeature] = useState(null);
  const [showACModal, setShowACModal] = useState(false);

  /* ================= LOAD DATA ================= */
  useEffect(() => {
    fetch("/geojson/PUNJAB_parliament.geojson")
      .then((r) => r.json())
      .then(setParliamentData);
  }, []);

  useEffect(() => {
    if (zoom >= 9 && !assemblyData) {
      fetch("/geojson/PUNJAB_ASSEMBLY.geojson")
        .then((r) => r.json())
        .then(setAssemblyData);
    }
  }, [zoom, assemblyData]);

  /* ================= ASSEMBLY CLICK ================= */
  const onEachAssemblyFeature = (feature, layer) => {
    layer.on({
      click: () => {
        setActiveAC({
          acName: feature.properties.AC_NAME,
          pcName: feature.properties.PC_NAME,
        });

        setSelected({
          type: "Assembly",
          name: feature.properties.AC_NAME,
          number: feature.properties.AC_NO,
        });

        setACFeature(feature);
        setShowACModal(true);
      },
    });

    layer.bindTooltip(feature.properties.AC_NAME, { sticky: true });
  };

  return (
    <>
      <MapContainer
        center={[31.1471, 75.3412]}
        zoom={7}
        style={{ height: "90vh", width: "90vw" }}
      >
        <ZoomTracker setZoom={setZoom} />

        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {parliamentData && (
          <GeoJSON data={parliamentData} style={() => parliamentStyle(zoom)} />
        )}

        {assemblyData && zoom >= 9 && (
          <GeoJSON
            data={assemblyData}
            style={assemblyStyle}
            onEachFeature={onEachAssemblyFeature}
          />
        )}
      </MapContainer>


      {showACModal && activeAC && (
        <ACDetailModal
          activeAC={activeAC}
          acFeature={acFeature}
          onClose={() => setShowACModal(false)}
        />
      )}
    </>
  );
}
