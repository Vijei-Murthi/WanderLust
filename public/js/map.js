   const map = new mapboxgl.Map({
        accessToken: mapKey,
        container: 'map', // container ID
        center: listing.coordinates, // starting position [lng, lat]. Note that lat must be set between -90 and 90
        zoom: 9 // starting zoom
    });

const popupContent = document.createElement('div');
const popupTitle = document.createElement('h4');
popupTitle.textContent = listing.title;
const popupDetails = document.createElement('p');
popupDetails.textContent = 'Exact location provided after booking';
popupContent.append(popupTitle, popupDetails);

const marker = new mapboxgl.Marker({color: 'red'})  
        .setLngLat(listing.coordinates)  // Marker position [lng, lat]
        .setPopup(new mapboxgl.Popup({offset: 25})
        .setDOMContent(popupContent)) // add popup content as text, not HTML
        .addTo(map);
