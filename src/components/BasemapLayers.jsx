import { LayersControl, LayerGroup, TileLayer } from 'react-leaflet';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';

// Pilihan basemap (kontrol bawaan Leaflet, pojok kanan atas). Taruh di dalam <MapContainer>.
// satellite: buka dalam mode Satelit.
export default function BasemapLayers({ satellite = false }) {
  return (
    <LayersControl position="topright">
      <LayersControl.BaseLayer checked={!satellite} name="Peta">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap"
          maxZoom={19}
        />
      </LayersControl.BaseLayer>
      <LayersControl.BaseLayer checked={satellite} name="Satelit">
        <LayerGroup>
          <TileLayer
            url={`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`}
            attribution="&copy; Esri, Maxar, Earthstar Geographics"
            maxZoom={19}
          />
          {/* Label nama tempat & batas wilayah di atas citra */}
          <TileLayer url={`${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`} maxZoom={19} />
        </LayerGroup>
      </LayersControl.BaseLayer>
    </LayersControl>
  );
}
