import React from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

function PinPicker({position,onPick}) {
  useMapEvents({click:event=>onPick([event.latlng.lat,event.latlng.lng])});
  return position ? <Marker position={position} icon={L.divIcon({className:'location-pin',html:'<span></span>',iconSize:[20,20]})}/> : null;
}

export default function ReportMap({position,onPick}) {
  return <MapContainer center={[12.978,77.64]} zoom={13} scrollWheelZoom={false} className="map">
    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
    <PinPicker position={position} onPick={onPick}/>
  </MapContainer>;
}
