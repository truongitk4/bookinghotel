import React, { useState, useEffect, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';

const containerStyle = {
  width: '100%',
  height: '100%'
};

const MapComponent = ({ address, hotels = [], onLocationSelect, isPicker = false, zoom = 12 }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "",
  });

  const [map, setMap] = useState(null);
  const [center, setCenter] = useState({ lat: 16.047079, lng: 108.206230 }); // Da Nang default
  const [markers, setMarkers] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [pendingLocation, setPendingLocation] = useState(null);

  useEffect(() => {
    if (isLoaded) {
      const geocoder = new window.google.maps.Geocoder();
      
      if (hotels.length > 0) {
        const newMarkers = [];
        const promises = hotels.map(hotel => {
          return new Promise((resolve) => {
            // Nếu khách sạn đã có tọa độ thì dùng luôn, không thì geocode
            if (hotel.latitude && hotel.longitude) {
                newMarkers.push({
                    ...hotel,
                    position: { lat: parseFloat(hotel.latitude), lng: parseFloat(hotel.longitude) }
                });
                resolve();
            } else {
                geocoder.geocode({ address: hotel.address }, (results, status) => {
                  if (status === 'OK' && results[0]) {
                    const location = results[0].geometry.location;
                    newMarkers.push({
                      ...hotel,
                      position: { lat: location.lat(), lng: location.lng() }
                    });
                  }
                  resolve();
                });
            }
          });
        });

        Promise.all(promises).then(() => {
          setMarkers(newMarkers);
          if (newMarkers.length > 0) {
            setCenter(newMarkers[0].position);
          }
        });
      } else if (address && !isPicker) {
        geocoder.geocode({ address: address }, (results, status) => {
          if (status === 'OK' && results[0]) {
            const location = results[0].geometry.location;
            const pos = { lat: location.lat(), lng: location.lng() };
            setCenter(pos);
            setMarkers([{ id: 'single', position: pos, name: address }]);
          }
        });
      }
    }
  }, [isLoaded, address, hotels, isPicker]);

  const onMapClick = useCallback((e) => {
    if (isPicker) {
      const pos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setMarkers([{ id: 'picker', position: pos }]);
      setCenter(pos);
      
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: pos }, (results, status) => {
        let addressStr = `Tọa độ: ${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}`;
        if (status === 'OK' && results[0]) {
          addressStr = results[0].formatted_address;
        }
        
        setPendingLocation({
          address: addressStr,
          lat: pos.lat,
          lng: pos.lng,
          url: `https://www.google.com/maps?q=${pos.lat},${pos.lng}`
        });
      });
    }
    setSelectedHotel(null);
  }, [isPicker]);

  const handleConfirmLocation = () => {
    if (pendingLocation && onLocationSelect) {
      onLocationSelect(pendingLocation);
      setPendingLocation(null);
    }
  };

  const onLoad = useCallback(function callback(map) {
    setMap(map);
  }, []);

  const onUnmount = useCallback(function callback(map) {
    setMap(null);
  }, []);

  if (!isLoaded) return <div style={{ padding: '20px', textAlign: 'center' }}>{t('common.loading_map')}</div>;

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '400px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e0e0e0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={zoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={onMapClick}
        options={{
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
        }}
      >
        {markers.map(marker => (
          <Marker 
            key={marker.id} 
            position={marker.position} 
            onClick={() => setSelectedHotel(marker)}
          />
        ))}

         {selectedHotel && selectedHotel.id !== 'picker' && selectedHotel.id !== 'single' && (
             <InfoWindow
                 position={selectedHotel.position}
                 onCloseClick={() => setSelectedHotel(null)}
             >
                 <div style={{ padding: '8px', maxWidth: '200px' }}>
                     <h4 style={{ margin: '0 0 8px 0' }}>{selectedHotel.name}</h4>
                     <Button 
                         type="primary" 
                         size="small" 
                         onClick={() => navigate(`/discover/detail/${selectedHotel.id}`)}
                     >
                         {t('detail.view_now')}
                     </Button>
                 </div>
             </InfoWindow>
         )}

         {pendingLocation && (
             <InfoWindow
                 position={{ lat: pendingLocation.lat, lng: pendingLocation.lng }}
                 onCloseClick={() => setPendingLocation(null)}
             >
                 <div style={{ padding: '8px', maxWidth: '250px' }}>
                     <p style={{ margin: '0 0 10px 0', fontSize: '14px' }}><strong>Địa chỉ đã chọn:</strong><br/>{pendingLocation.address}</p>
                     <Button 
                         type="primary" 
                         size="small" 
                         block
                         onClick={handleConfirmLocation}
                     >
                         Xác nhận địa chỉ này
                     </Button>
                 </div>
             </InfoWindow>
         )}
      </GoogleMap>
    </div>
  );
};

export default React.memo(MapComponent);

