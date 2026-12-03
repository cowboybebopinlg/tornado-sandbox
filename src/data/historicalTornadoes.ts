/**
 * @fileoverview Curated historical NOAA tornado dataset with real-world WGS84 GPS coordinates,
 * archived NOAA WSR-88D NEXRAD radar timestamps, and in-depth historical dossiers for the
 * Netflix-style Turnstile & Mission Launchpad.
 */

import type { HistoricalTornado } from '../types/sandbox';

export const HISTORICAL_TORNADOES: HistoricalTornado[] = [
  {
    id: 'bridge-creek-1999',
    name: 'Bridge Creek–Moore',
    nickname: 'The 302 MPH Speed King',
    date: 'May 3, 1999',
    state: 'Oklahoma',
    region: 'Grady & Cleveland Counties, OK',
    efRating: 5,
    maxWindMph: 302,
    widthYards: 1760,
    lengthMiles: 38,
    durationMinutes: 85,
    centerGeo: { lat: 35.285, lon: -97.565 },
    mapZoom: 11,
    stormType: 'Classic Supercell Wedge',
    majorHighways: ['I-44 (H.E. Bailey Turnpike)', 'I-35', 'OK-37', 'US-62'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KTLX',
      stationName: 'Oklahoma City (Twin Lakes), OK',
      utcTimestamps: [
        '1999-05-03T23:25:00Z',
        '1999-05-03T23:40:00Z',
        '1999-05-03T23:55:00Z',
        '1999-05-04T00:10:00Z',
        '1999-05-04T00:25:00Z',
      ],
      radarHistoryNote:
        'KTLX NEXRAD Doppler radar & mobile Doppler on Wheels captured one of the clearest purple hook echoes and debris balls of the 1990s!',
    },
    dossier: {
      categoryBadge: 'All-Time Wind Speed Record',
      meteorologicalSetup:
        'On the afternoon of May 3, 1999, warm, humid air from the Gulf of Mexico collided with dry desert air from West Texas along a boundary called a "dryline." Extreme atmospheric energy (over 5,800 J/kg of CAPE) caused towering supercell thunderstorms to explode across central Oklahoma.',
      scientificLegacy:
        'Dr. Joshua Wurman’s mobile "Doppler on Wheels" (DOW) radar truck parked near Bridge Creek and measured winds of 302 mph (±20 mph) just 100 feet above the ground—the fastest wind speed ever recorded on Earth! It also led to the creation of the famous "Tornado Emergency" alert.',
      safetyLesson:
        'Above-ground steel and concrete "storm safe rooms" became popular across Oklahoma after this storm because they protected families even against 300 mph F5 winds!',
      timeline: [
        {
          time: '6:23 PM CDT',
          title: 'Touchdown Near Amber, OK',
          detail: 'Touches down in rural Grady County as a narrow cone and quickly pulls in dust along Highway 92.',
          efAtMoment: 2,
        },
        {
          time: '6:54 PM CDT',
          title: '302 MPH World Record at Bridge Creek',
          detail: 'Expands into a 1-mile-wide black wedge. Doppler on Wheels measures 302 mph winds inside the funnel!',
          efAtMoment: 5,
        },
        {
          time: '7:12 PM CDT',
          title: 'Canadian River & Newcastle Crossing',
          detail: 'Crosses the wide sandy riverbed of the Canadian River and heads northeast along I-44 toward Moore.',
          efAtMoment: 4,
        },
        {
          time: '7:30 PM CDT',
          title: 'First-Ever "Tornado Emergency" Issued for Moore',
          detail: 'Forecasters issue the very first "Tornado Emergency" in NWS history as the wedge crosses Interstate 35 in Moore.',
          efAtMoment: 5,
        },
        {
          time: '7:48 PM CDT',
          title: 'Rope-Out Over SE Oklahoma City',
          detail: 'Weakens and narrows into a twisting white rope near I-240 after 85 minutes on the ground.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Storm chasers with a special radar truck called "Doppler on Wheels" clocked this monster at 302 mph near Bridge Creek and Moore, Oklahoma—faster than a Formula 1 race car!',
    funFact:
      '302 mph is the fastest wind speed ever measured anywhere on planet Earth!',
    path: [
      { x: -36, z: 24, lat: 35.112, lon: -97.812, landmark: 'Amber, OK (Touchdown)', intensityScale: 0.55, widthYardsAtPoint: 350 },
      { x: -18, z: 12, lat: 35.228, lon: -97.705, landmark: 'Bridge Creek, OK (302 mph Measured!)', intensityScale: 1.25, widthYardsAtPoint: 1760 },
      { x: 0, z: 0, lat: 35.292, lon: -97.585, landmark: 'Newcastle, OK', intensityScale: 1.1, widthYardsAtPoint: 1320 },
      { x: 18, z: -14, lat: 35.339, lon: -97.486, landmark: 'Moore, OK', intensityScale: 1.2, widthYardsAtPoint: 1580 },
      { x: 34, z: -28, lat: 35.425, lon: -97.405, landmark: 'SE Oklahoma City (Lift)', intensityScale: 0.45, widthYardsAtPoint: 260 },
    ],
  },
  {
    id: 'el-reno-2013',
    name: 'El Reno Giant',
    nickname: 'Widest Tornado in History',
    date: 'May 31, 2013',
    state: 'Oklahoma',
    region: 'Canadian County, OK',
    efRating: 3,
    maxWindMph: 295,
    widthYards: 4576,
    lengthMiles: 16.2,
    durationMinutes: 40,
    centerGeo: { lat: 35.485, lon: -97.935 },
    mapZoom: 12,
    stormType: 'Multi-Vortex Mega-Wedge',
    majorHighways: ['I-40', 'US-81', 'Reuter Rd', 'Radio Rd', 'Banner Rd'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KTLX',
      stationName: 'Oklahoma City (Twin Lakes), OK',
      utcTimestamps: [
        '2013-05-31T23:05:00Z',
        '2013-05-31T23:15:00Z',
        '2013-05-31T23:25:00Z',
        '2013-05-31T23:35:00Z',
      ],
      radarHistoryNote:
        'High-resolution Dual-Pol NEXRAD radar at KTLX watched this storm’s hook echo balloon to an unprecedented 2.6 miles wide in under 15 minutes!',
    },
    dossier: {
      categoryBadge: 'All-Time Width Record (2.6 Miles)',
      meteorologicalSetup:
        'A stalled cold front over central Oklahoma met extreme afternoon heat and moisture. When the cap broke southwest of El Reno, the supercell’s rotating updraft (mesocyclone) dropped almost all the way to the ground.',
      scientificLegacy:
        'Set the world record for the widest tornado ever documented at 2.6 miles (4,576 yards) wide! Wait—why is a 295 mph tornado only rated EF3? Because the EF scale only measures damage to buildings hit, and El Reno stayed mostly over open country farm fields!',
      safetyLesson:
        'Never try to outrun a tornado in a car on congested highways! Tornadoes can double in width and change direction from southeast to northeast in seconds.',
      timeline: [
        {
          time: '6:03 PM CDT',
          title: 'Multi-Vortex Touchdown SW of El Reno',
          detail: 'Begins as a cluster of dancing sub-vortices spinning beneath a huge dark wall cloud near Highway 81.',
          efAtMoment: 2,
        },
        {
          time: '6:12 PM CDT',
          title: 'Sudden Sharp Turn & Rapid Expansion',
          detail: 'Explodes from 1 mile wide to over 2 miles wide in less than 3 minutes while accelerating past 50 mph!',
          efAtMoment: 3,
        },
        {
          time: '6:22 PM CDT',
          title: '2.6-Mile Record Width Near El Reno Airport',
          detail: 'Reaches 2.6 miles across! Mobile radar measures 295 mph winds inside inner sub-vortices over open farmland.',
          efAtMoment: 3,
        },
        {
          time: '6:43 PM CDT',
          title: 'Lifts Just Prior to Interstate 40 Traffic',
          detail: 'Fortunately occlusion wraps rain around the updraft and the funnel lifts near Banner Road before hitting OKC.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Just south of El Reno, Oklahoma, this tornado grew to an unbelievable 2.6 miles wide! Inside the main funnel, smaller mini-tornadoes called "sub-vortices" spun around like a carousel.',
    funFact:
      'At 2.6 miles across (4,576 yards), you could line up 45 football fields side-by-side inside this single tornado!',
    path: [
      { x: -32, z: -6, lat: 35.495, lon: -98.055, landmark: 'SW of El Reno, OK (Touchdown)', intensityScale: 0.75, widthYardsAtPoint: 880 },
      { x: -10, z: 6, lat: 35.468, lon: -97.965, landmark: 'US-81 Highway Crossing', intensityScale: 1.35, widthYardsAtPoint: 3600 },
      { x: 12, z: 2, lat: 35.482, lon: -97.882, landmark: 'El Reno Regional Airport (2.6 Mi Wide!)', intensityScale: 1.3, widthYardsAtPoint: 4576 },
      { x: 30, z: -14, lat: 35.518, lon: -97.815, landmark: 'Interstate 40 Near Banner Rd', intensityScale: 0.55, widthYardsAtPoint: 700 },
    ],
  },
  {
    id: 'tri-state-1925',
    name: 'Great Tri-State Tornado',
    nickname: 'The 219-Mile Marathon Storm',
    date: 'March 18, 1925',
    state: 'MO • IL • IN',
    region: 'Reynolds Co, MO to Pike Co, IN',
    efRating: 5,
    maxWindMph: 260,
    widthYards: 1760,
    lengthMiles: 219,
    durationMinutes: 210,
    centerGeo: { lat: 37.88, lon: -89.12 },
    mapZoom: 9,
    stormType: 'Fast-Moving Long-Track',
    majorHighways: ['US-51', 'IL-13', 'IL-14', 'IN-64'],
    nexrad: {
      hasDigitalNexrad: false,
      stationId: 'PRE-RADAR (1925)',
      stationName: 'Pre-Radar Era (Reconstructed Supercell Hook)',
      utcTimestamps: ['1925-03-18T20:00:00Z'],
      radarHistoryNote:
        'In 1925, weather radar hadn’t been invented yet! Scientists later reconstructed what this 219-mile monster supercell would have looked like on modern Doppler radar.',
    },
    dossier: {
      categoryBadge: 'All-Time Track Length Record (219 Mi)',
      meteorologicalSetup:
        'A fast-moving spring low-pressure center raced from Arkansas into the Ohio River Valley, pulling unseasonably warm 75°F air northward under a screaming 120+ mph jet stream.',
      scientificLegacy:
        'In 1925, the U.S. Weather Bureau wasn’t even allowed to print the word "tornado" in forecasts for fear of causing panic! This historic 3.5-hour storm proved that public sky-spotter networks and early warnings were essential.',
      safetyLesson:
        'Modern NOAA Weather Radios and smartphone alerts exist today so towns have 15–45 minutes of warning—something towns in 1925 never had!',
      timeline: [
        {
          time: '1:01 PM CST',
          title: 'Touchdown in the Missouri Ozarks',
          detail: 'Forms in rugged hills near Ellington, Missouri and accelerates northeast at over 60 mph.',
          efAtMoment: 3,
        },
        {
          time: '2:30 PM CST',
          title: 'Crossing the Mighty Mississippi River',
          detail: 'Churns massive waves across the Mississippi River into Southern Illinois and grows to a full mile wide.',
          efAtMoment: 5,
        },
        {
          time: '2:34 PM CST',
          title: 'Impact at Murphysboro & De Soto, IL',
          detail: 'Looks like a rolling black fog bank on the ground—so wide that many farmers thought it was just a dark raincloud.',
          efAtMoment: 5,
        },
        {
          time: '4:00 PM CST',
          title: '73 MPH Sprint Across the Wabash River into Indiana',
          detail: 'Races across the Indiana border at an average forward speed of 73 mph before finally lifting near Princeton at 4:30 PM.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'Stayed on the ground for 3.5 hours non-stop, racing across Missouri, crossing the Mississippi River into Illinois, and charging into Indiana at highway speeds up to 73 mph!',
    funFact:
      'It holds the all-time world record for the longest continuous distance traveled by a single tornado: 219 miles!',
    path: [
      { x: -42, z: 22, lat: 37.22, lon: -90.42, landmark: 'Ellington, MO (Touchdown)', intensityScale: 0.75, widthYardsAtPoint: 600 },
      { x: -20, z: 10, lat: 37.65, lon: -89.68, landmark: 'Mississippi River Crossing', intensityScale: 1.15, widthYardsAtPoint: 1500 },
      { x: 0, z: 0, lat: 37.764, lon: -89.335, landmark: 'Murphysboro & De Soto, IL', intensityScale: 1.25, widthYardsAtPoint: 1760 },
      { x: 22, z: -10, lat: 37.995, lon: -88.45, landmark: 'McLeansboro, IL', intensityScale: 1.1, widthYardsAtPoint: 1320 },
      { x: 42, z: -22, lat: 38.36, lon: -87.55, landmark: 'Princeton, IN (Lift)', intensityScale: 0.7, widthYardsAtPoint: 500 },
    ],
  },
  {
    id: 'joplin-2011',
    name: 'Joplin Supercell',
    nickname: 'Rapid-Growth Rain-Wrapped Wedge',
    date: 'May 22, 2011',
    state: 'Missouri',
    region: 'Jasper & Newton Counties, MO',
    efRating: 5,
    maxWindMph: 200,
    widthYards: 1760,
    lengthMiles: 22.1,
    durationMinutes: 38,
    centerGeo: { lat: 37.065, lon: -94.51 },
    mapZoom: 12,
    stormType: 'Rain-Wrapped Multi-Vortex',
    majorHighways: ['I-44', 'US-71 (Range Line Rd)', '20th St', 'Main St', 'Schifferdecker Ave'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KSGF',
      stationName: 'Springfield Regional Airport, MO',
      utcTimestamps: [
        '2011-05-22T22:35:00Z',
        '2011-05-22T22:45:00Z',
        '2011-05-22T22:55:00Z',
        '2011-05-22T23:05:00Z',
      ],
      radarHistoryNote:
        'Springfield NEXRAD (KSGF) detected a massive 65+ dBZ purple reflectivity core and debris lofted 35,000 feet into the stratosphere!',
    },
    dossier: {
      categoryBadge: 'Dual-Pol Debris Signature Milestone',
      meteorologicalSetup:
        'Two developing thunderstorms merged just west of the Kansas–Missouri state line on a hot May Sunday afternoon, supercharging the low-level rotation directly on the western edge of Joplin.',
      scientificLegacy:
        'Showcased the life-saving power of Dual-Polarization radar’s "Tornadic Debris Signature" (TDS), which lets meteorologists tell the difference between raindrops and flying building debris even when a tornado is hidden inside heavy rain.',
      safetyLesson:
        'Don’t wait until you can see a funnel outside your window! Many large wedge tornadoes are completely "rain-wrapped" and look like dark walls of rain.',
      timeline: [
        {
          time: '5:34 PM CDT',
          title: 'Touchdown Just West of Schifferdecker Ave',
          detail: 'Touches down near the KS/MO border and expands from 100 yards wide to 3/4 of a mile wide in less than 60 seconds!',
          efAtMoment: 3,
        },
        {
          time: '5:41 PM CDT',
          title: 'EF5 Peak Intensity Over Central Joplin',
          detail: 'Envelops Cunningham Park and St. John’s Regional Medical Center with 200+ mph winds while wrapped in torrential rain.',
          efAtMoment: 5,
        },
        {
          time: '5:46 PM CDT',
          title: 'Crossing Range Line Road (US-71)',
          detail: 'Maintains a full 1-mile width across Joplin’s main commercial corridor before heading southeast toward Interstate 44.',
          efAtMoment: 5,
        },
        {
          time: '6:12 PM CDT',
          title: 'Dissipation Near Diamond, MO',
          detail: 'Crosses I-44 and gradually weakens over rural Newton County farmland.',
          efAtMoment: 2,
        },
      ],
    },
    summary:
      'Started near the Kansas-Missouri state line and exploded into a full mile-wide EF5 wedge in just minutes right over Joplin, hidden behind curtains of heavy rain.',
    funFact:
      'Its updraft was so strong that weather radar saw debris lifted more than 35,000 feet high—as high as passenger jets fly!',
    path: [
      { x: -34, z: 3, lat: 37.075, lon: -94.615, landmark: 'West of Schifferdecker Ave (Touchdown)', intensityScale: 0.6, widthYardsAtPoint: 250 },
      { x: -12, z: 2, lat: 37.072, lon: -94.535, landmark: 'St. John’s Hospital & Cunningham Park', intensityScale: 1.25, widthYardsAtPoint: 1650 },
      { x: 10, z: 0, lat: 37.067, lon: -94.475, landmark: 'Joplin High School & Range Line Rd', intensityScale: 1.2, widthYardsAtPoint: 1760 },
      { x: 32, z: -5, lat: 37.042, lon: -94.335, landmark: 'Diamond, MO (I-44 Crossing)', intensityScale: 0.5, widthYardsAtPoint: 400 },
    ],
  },
  {
    id: 'tuscaloosa-2011',
    name: 'Tuscaloosa–Birmingham',
    nickname: 'The Horizontal Vortex Giant',
    date: 'April 27, 2011',
    state: 'Alabama',
    region: 'Tuscaloosa & Jefferson Counties, AL',
    efRating: 4,
    maxWindMph: 190,
    widthYards: 2600,
    lengthMiles: 80.7,
    durationMinutes: 92,
    centerGeo: { lat: 33.36, lon: -87.18 },
    mapZoom: 10,
    stormType: 'Super Outbreak Wedge',
    majorHighways: ['I-20 / I-59', 'US-82 (McFarland Blvd)', '15th St', 'I-65'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KBMX',
      stationName: 'Birmingham (Shelby County Airport), AL',
      utcTimestamps: [
        '2011-04-27T21:55:00Z',
        '2011-04-27T22:15:00Z',
        '2011-04-27T22:35:00Z',
        '2011-04-27T22:55:00Z',
      ],
      radarHistoryNote:
        'Birmingham NEXRAD (KBMX) tracked this textbook supercell for over 80 miles as it marched up the I-20/I-59 corridor between Tuscaloosa and Birmingham!',
    },
    dossier: {
      categoryBadge: '2011 Super Outbreak Flagship',
      meteorologicalSetup:
        'April 27, 2011 was the peak of the largest tornado outbreak in world history (360 tornadoes across 4 days). A powerful low-level jet stream pumped warm Gulf moisture into Alabama beneath extreme wind shear.',
      scientificLegacy:
        'Live TV tower cameras in Tuscaloosa and Birmingham recorded crystal-clear footage of "horizontal vortices"—spinning sideways tubes of cloud shooting out of the main funnel wall—helping physicists model 3D vortex turbulence.',
      safetyLesson:
        'Interior closets, bathrooms, and basements on the lowest floor are the safest places when a long-track supercell follows an interstate corridor.',
      timeline: [
        {
          time: '4:43 PM CDT',
          title: 'Touchdown in Forested Greene County, AL',
          detail: 'Touches down in pine forests southwest of Tuscaloosa and rapidly intensifies as it crosses the Black Warrior River.',
          efAtMoment: 3,
        },
        {
          time: '5:13 PM CDT',
          title: 'Crossing Tuscaloosa (15th St & McFarland Blvd)',
          detail: 'Passes just south of the University of Alabama stadium as a 1-mile-wide multi-vortex wedge with dramatic horizontal vortices.',
          efAtMoment: 4,
        },
        {
          time: '5:45 PM CDT',
          title: '1.5-Mile Width Along the I-20/I-59 Corridor',
          detail: 'Reaches its maximum width of 1.5 miles (2,600 yards) while tracking across rural hills toward Jefferson County.',
          efAtMoment: 4,
        },
        {
          time: '6:00 PM CDT',
          title: 'Northern Birmingham Suburbs & Lift',
          detail: 'Passes Concord, Pleasant Grove, and Fultondale north of downtown Birmingham before lifting after 80.7 miles.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'Part of the historic 2011 Super Outbreak, when 360 tornadoes touched down in 4 days! News tower cameras captured sideways spinning cloud tentacles shooting out of its sides.',
    funFact:
      'Leaves, photos, and light items from Tuscaloosa were carried by the storm’s upper winds over 100 miles away!',
    path: [
      { x: -38, z: 24, lat: 33.04, lon: -87.78, landmark: 'Greene County, AL (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 600 },
      { x: -16, z: 10, lat: 33.195, lon: -87.525, landmark: 'Tuscaloosa (15th St & McFarland Blvd)', intensityScale: 1.2, widthYardsAtPoint: 2200 },
      { x: 8, z: -6, lat: 33.42, lon: -87.12, landmark: 'Concord & Pleasant Grove, AL', intensityScale: 1.2, widthYardsAtPoint: 2600 },
      { x: 36, z: -24, lat: 33.61, lon: -86.72, landmark: 'North Birmingham Suburbs (Lift)', intensityScale: 0.6, widthYardsAtPoint: 550 },
    ],
  },
  {
    id: 'greensburg-2007',
    name: 'Greensburg Night Monster',
    nickname: 'First Ever EF5 Tornado',
    date: 'May 4, 2007',
    state: 'Kansas',
    region: 'Kiowa County, KS',
    efRating: 5,
    maxWindMph: 205,
    widthYards: 2992,
    lengthMiles: 28.8,
    durationMinutes: 63,
    centerGeo: { lat: 37.603, lon: -99.293 },
    mapZoom: 11,
    stormType: 'Nocturnal Cyclic Supercell',
    majorHighways: ['US-54', 'US-183', 'Main St (Greensburg)'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KDDC',
      stationName: 'Dodge City Regional Airport, KS',
      utcTimestamps: [
        '2007-05-05T02:25:00Z',
        '2007-05-05T02:40:00Z',
        '2007-05-05T02:50:00Z',
        '2007-05-05T03:05:00Z',
      ],
      radarHistoryNote:
        'Because this tornado struck in pitch-black darkness at 9:45 PM CDT, Dodge City NEXRAD (KDDC) was the eyes in the sky that gave Greensburg a 39-minute life-saving warning!',
    },
    dossier: {
      categoryBadge: 'First EF5 in History & Green Rebuild',
      meteorologicalSetup:
        'As darkness fell over the Kansas plains on May 4, 2007, a warm nocturnal low-level jet stream fed a giant "cyclic" supercell that produced over 20 tornadoes in a single evening!',
      scientificLegacy:
        'On February 1, 2007, meteorologists upgraded from the 1971 Fujita (F) scale to the Enhanced Fujita (EF) scale. Three months later, Greensburg became the first tornado in history rated EF5. Afterward, Greensburg rebuilt itself as America’s model 100% wind-powered LEED Platinum green town!',
      safetyLesson:
        'Nighttime tornadoes are extra dangerous because you can only see them when lightning flashes—always keep weather alerts turned on overnight!',
      timeline: [
        {
          time: '9:03 PM CDT',
          title: 'Nocturnal Touchdown in Comanche County',
          detail: 'Forms in total darkness south of Greensburg and rapidly widens across open Kansas ranchland.',
          efAtMoment: 3,
        },
        {
          time: '9:25 PM CDT',
          title: 'NWS Issues 39-Minute Advance Warning',
          detail: 'Seeing a huge velocity couplet on KDDC radar, forecasters sound sirens and issue a Tornado Emergency.',
          efAtMoment: 4,
        },
        {
          time: '9:45 PM CDT',
          title: '1.7-Mile-Wide Wedge Crosses US-54 & Greensburg',
          detail: 'At 1.7 miles wide, the funnel is wider than the entire town of Greensburg! Illuminated only by continuous lightning.',
          efAtMoment: 5,
        },
        {
          time: '10:05 PM CDT',
          title: 'Full 360-Degree Loop North of Town',
          detail: 'Performs a rare clockwise loop over open fields northwest of Greensburg before lifting—while a new sister tornado forms nearby!',
          efAtMoment: 2,
        },
      ],
    },
    summary:
      'Struck Greensburg, Kansas late at night at 1.7 miles wide—only visible when giant lightning bolts flashed behind it! Afterward, the town rebuilt as a wind-powered green city.',
    funFact:
      'This was the very first tornado in history rated EF5 after scientists switched to the new Enhanced Fujita (EF) scale in 2007!',
    path: [
      { x: -28, z: 24, lat: 37.43, lon: -99.42, landmark: 'Comanche County Line (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 750 },
      { x: -6, z: 4, lat: 37.603, lon: -99.293, landmark: 'Downtown Greensburg, KS (1.7 Mi Wide!)', intensityScale: 1.3, widthYardsAtPoint: 2992 },
      { x: 14, z: -12, lat: 37.69, lon: -99.21, landmark: 'North of US-54 Highway', intensityScale: 1.1, widthYardsAtPoint: 2100 },
      { x: 26, z: -22, lat: 37.75, lon: -99.24, landmark: 'NW Loop Turn (Lift)', intensityScale: 0.5, widthYardsAtPoint: 450 },
    ],
  },
  {
    id: 'jarrell-1997',
    name: 'Jarrell Dead-Man Walking',
    nickname: 'The Slow-Motion Giant',
    date: 'May 27, 1997',
    state: 'Texas',
    region: 'Williamson County, TX',
    efRating: 5,
    maxWindMph: 260,
    widthYards: 1320,
    lengthMiles: 7.6,
    durationMinutes: 23,
    centerGeo: { lat: 30.825, lon: -97.62 },
    mapZoom: 12,
    stormType: 'Slow-Moving Multi-Vortex',
    majorHighways: ['I-35', 'FM-487', 'Double Creek Dr', 'County Rd 305'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KGRK',
      stationName: 'Central Texas (Fort Cavazos / Granger), TX',
      utcTimestamps: [
        '1997-05-27T20:35:00Z',
        '1997-05-27T20:45:00Z',
        '1997-05-27T20:55:00Z',
      ],
      radarHistoryNote:
        'Central Texas NEXRAD (KGRK) showed this supercell expanding explosively southwestward along an outflow boundary right along Interstate 35!',
    },
    dossier: {
      categoryBadge: 'Most Unusual Backward-Moving Track',
      meteorologicalSetup:
        'Instead of moving northeast like 95% of U.S. tornadoes, this supercell "back-built" southwestward down a cold front boundary parallel to Interstate 35 in Central Texas amid extreme instability (7,000+ J/kg CAPE).',
      scientificLegacy:
        'Produced famous photographs of a multi-vortex formation where two suction vortices looked like giant legs walking across the prairie. Because it moved so slowly (under 10–15 mph), it scoured 18 inches of soil and ripped 500 feet of asphalt off County Road 305!',
      safetyLesson:
        'When a tornado moves very slowly, its winds batter the ground for minutes instead of seconds, making underground shelters vital.',
      timeline: [
        {
          time: '3:40 PM CDT',
          title: 'Skinny Rope Touchdown Near County Line',
          detail: 'Begins as a harmless-looking white rope tornado near the Bell–Williamson county line.',
          efAtMoment: 1,
        },
        {
          time: '3:45 PM CDT',
          title: 'Multi-Vortex "Walking Legs" Phase',
          detail: 'Develops multiple companion vortices that appear to step across the fields west of I-35.',
          efAtMoment: 3,
        },
        {
          time: '3:48 PM CDT',
          title: 'Rapid Expansion into 3/4-Mile Black Wedge',
          detail: 'Morphs into a towering 3/4-mile-wide black cylinder moving slowly southwest across Double Creek Road.',
          efAtMoment: 5,
        },
        {
          time: '4:03 PM CDT',
          title: 'Sudden Stall & Dissipation in Cedar Woods',
          detail: 'After traveling only 7.6 miles in 23 minutes, the vortex stalls and dissipates in a wooded area.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Started as a skinny rope tornado and suddenly expanded into a massive 3/4-mile-wide black pillar that crawled backward down the storm front at barely 10–15 mph.',
    funFact:
      'Because it moved so slowly over the same spot, its winds literally peeled the asphalt pavement right off the country roads!',
    path: [
      { x: -22, z: -18, lat: 30.865, lon: -97.595, landmark: 'Bell-Williamson County Line', intensityScale: 0.6, widthYardsAtPoint: 150 },
      { x: -4, z: -2, lat: 30.835, lon: -97.615, landmark: 'Double Creek Estates, Jarrell, TX', intensityScale: 1.3, widthYardsAtPoint: 1320 },
      { x: 18, z: 16, lat: 30.798, lon: -97.64, landmark: 'Forest North of Georgetown (Lift)', intensityScale: 0.5, widthYardsAtPoint: 300 },
    ],
  },
  {
    id: 'xenia-1974',
    name: '1974 Xenia Super Outbreak',
    nickname: 'The 1974 Super Outbreak Boss',
    date: 'April 3, 1974',
    state: 'Ohio',
    region: 'Greene County, OH',
    efRating: 5,
    maxWindMph: 250,
    widthYards: 1300,
    lengthMiles: 32,
    durationMinutes: 37,
    centerGeo: { lat: 39.685, lon: -83.93 },
    mapZoom: 11,
    stormType: 'Twin-Funnel Merger Wedge',
    majorHighways: ['US-35', 'US-42', 'US-68', 'Main St (Xenia)'],
    nexrad: {
      hasDigitalNexrad: false,
      stationId: 'WSR-57 (CVG)',
      stationName: 'Pre-NEXRAD Vintage Analog Radar (1974)',
      utcTimestamps: ['1974-04-03T20:40:00Z'],
      radarHistoryNote:
        'In 1974, digital NEXRAD Doppler radar didn’t exist yet! Meteorologists spotted a glowing green hook on an old 1957 analog radar screen and helped inspire today’s NEXRAD network!',
    },
    dossier: {
      categoryBadge: 'Storm That Inspired Doppler Radar',
      meteorologicalSetup:
        'On April 3–4, 1974, 148 tornadoes struck 13 states in just 18 hours! A deep low-pressure system over the Midwest created three separate squall lines of rotating supercells across the Ohio Valley.',
      scientificLegacy:
        'A 16-year-old resident named Bruce Boyd filmed the Xenia tornado on an 8mm home movie camera, capturing two separate funnels orbiting each other before merging into a giant F5 wedge! Dr. Ted Fujita studied this film to pioneer his famous multi-vortex suction theory.',
      safetyLesson:
        'After the 1974 Xenia tornado, Ohio cities installed loud outdoor warning sirens and schools began practicing regular tornado drills that save lives to this day.',
      timeline: [
        {
          time: '4:30 PM EDT',
          title: 'Twin Funnels Touch Down Near Bellbrook, OH',
          detail: 'Two distinct funnels descend from the same rotating wall cloud southwest of Xenia and merge into one!',
          efAtMoment: 3,
        },
        {
          time: '4:40 PM EDT',
          title: 'Crossing Downtown Xenia & US-35',
          detail: 'Races through Xenia at 50 mph as a multi-vortex wedge, filmed on famous 8mm film.',
          efAtMoment: 5,
        },
        {
          time: '4:47 PM EDT',
          title: 'Wilberforce University Campus',
          detail: 'Continues northeast across US-42 through Wilberforce before weakening over Clark County.',
          efAtMoment: 4,
        },
        {
          time: '5:07 PM EDT',
          title: 'Lift Near South Vienna, OH',
          detail: 'Lifts after a 32-mile track across Greene and Clark Counties.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'During the famous 1974 Super Outbreak (148 tornadoes in 18 hours!), witnesses watched two separate funnels dance around each other and merge into one giant wedge outside Xenia, Ohio.',
    funFact:
      'This storm helped inspire scientists to install the nationwide Doppler Weather Radar network we use today!',
    path: [
      { x: -32, z: 20, lat: 39.58, lon: -84.08, landmark: 'Bellbrook, OH (Touchdown)', intensityScale: 0.7, widthYardsAtPoint: 500 },
      { x: -8, z: 4, lat: 39.685, lon: -83.93, landmark: 'Downtown Xenia, OH', intensityScale: 1.25, widthYardsAtPoint: 1300 },
      { x: 14, z: -10, lat: 39.718, lon: -83.88, landmark: 'Wilberforce University', intensityScale: 1.15, widthYardsAtPoint: 1050 },
      { x: 34, z: -22, lat: 39.84, lon: -83.65, landmark: 'South Vienna, OH (Lift)', intensityScale: 0.5, widthYardsAtPoint: 300 },
    ],
  },
  {
    id: 'central-fl-1998',
    name: 'Kissimmee Night Outbreak',
    nickname: 'The El Niño Jet Stream Express',
    date: 'February 22, 1998',
    state: 'Florida',
    region: 'Osceola & Orange Counties, FL',
    efRating: 3,
    maxWindMph: 165,
    widthYards: 440,
    lengthMiles: 14,
    durationMinutes: 20,
    centerGeo: { lat: 28.305, lon: -81.35 },
    mapZoom: 12,
    stormType: 'Jet-Stream Nocturnal Cell',
    majorHighways: ['Florida Turnpike', 'US-192', 'US-441 (Orange Blossom Trail)', 'FL-417'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KMLB',
      stationName: 'Melbourne National Weather Service, FL',
      utcTimestamps: [
        '1998-02-23T04:30:00Z',
        '1998-02-23T04:40:00Z',
        '1998-02-23T04:50:00Z',
      ],
      radarHistoryNote:
        'Melbourne NEXRAD (KMLB) tracked a line of fast-moving rotating supercells racing northeast off the Gulf of Mexico at over 50 mph!',
    },
    dossier: {
      categoryBadge: 'Strongest El Niño Winter Outbreak',
      meteorologicalSetup:
        'During the powerful 1997–1998 El Niño winter, the subtropical jet stream dipped right over Florida at 140 mph, turning warm Gulf of Mexico thunderstorms into fast-spinning nocturnal supercells.',
      scientificLegacy:
        'Proved that major F3+ supercell tornadoes can happen outside the Great Plains and even in the middle of winter (February) when El Niño supercharges the jet stream!',
      safetyLesson:
        'NOAA Weather Radios with loud bed-shaker alarms were widely distributed across Florida after 1998 to wake families during late-night storms.',
      timeline: [
        {
          time: '11:32 PM EST',
          title: 'Touchdown Near Lake Tohopekaliga',
          detail: 'Touches down along the western shore of Lake Tohopekaliga near Kissimmee as a waterspout-turned-tornado.',
          efAtMoment: 2,
        },
        {
          time: '11:38 PM EST',
          title: 'Peak F3 Winds Across Kissimmee & US-192',
          detail: 'Reaches 165 mph winds as it crosses US-192 and the Florida Turnpike at nearly 45 mph forward speed.',
          efAtMoment: 3,
        },
        {
          time: '11:46 PM EST',
          title: 'SE Orlando Airport Corridor',
          detail: 'Skirts just southeast of Orlando International Airport (MCO) across Boggy Creek.',
          efAtMoment: 2,
        },
        {
          time: '11:52 PM EST',
          title: 'Lift in Eastern Orange County',
          detail: 'Lifts after a rapid 14-mile dash in just 20 minutes.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Powered by a super-charged winter El Niño jet stream, this fast-moving storm raced across Central Florida lakes and towns near Kissimmee and Orlando.',
    funFact:
      'Florida actually gets more tornadoes per square mile than almost any state outside Tornado Alley, though most are smaller waterspouts!',
    path: [
      { x: -26, z: 16, lat: 28.245, lon: -81.445, landmark: 'Lake Tohopekaliga Shore', intensityScale: 0.65, widthYardsAtPoint: 200 },
      { x: -4, z: 2, lat: 28.305, lon: -81.36, landmark: 'Kissimmee & Buenaventura Lakes, FL', intensityScale: 1.0, widthYardsAtPoint: 440 },
      { x: 18, z: -10, lat: 28.36, lon: -81.27, landmark: 'SE Orlando Intl Airport Corridor', intensityScale: 0.9, widthYardsAtPoint: 360 },
      { x: 32, z: -18, lat: 28.41, lon: -81.19, landmark: 'East Orange County (Lift)', intensityScale: 0.45, widthYardsAtPoint: 140 },
    ],
  },
  {
    id: 'moore-2013',
    name: 'Moore 2013 Supercell',
    nickname: 'The 1.3-Mile Metro Giant',
    date: 'May 20, 2013',
    state: 'Oklahoma',
    region: 'McClain & Cleveland Counties, OK',
    efRating: 5,
    maxWindMph: 210,
    widthYards: 2288,
    lengthMiles: 17,
    durationMinutes: 39,
    centerGeo: { lat: 35.325, lon: -97.52 },
    mapZoom: 12,
    stormType: 'High-Precipitation Wedge',
    majorHighways: ['I-44', 'I-35', 'SW 149th St', 'S Eastern Ave'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KTLX',
      stationName: 'Oklahoma City (Twin Lakes), OK',
      utcTimestamps: [
        '2013-05-20T19:55:00Z',
        '2013-05-20T20:05:00Z',
        '2013-05-20T20:15:00Z',
        '2013-05-20T20:25:00Z',
      ],
      radarHistoryNote:
        'KTLX Dual-Pol radar recorded a textbook Tornadic Debris Signature (TDS) over 2 miles wide and 20,000 feet tall as this EF5 crossed Newcastle and Moore!',
    },
    dossier: {
      categoryBadge: 'Most Tracked Dual-Pol EF5',
      meteorologicalSetup:
        'Fourteen years after the May 3, 1999 storm, an almost identical dryline and cold front intersection formed southwest of Oklahoma City on May 20, 2013.',
      scientificLegacy:
        'Because this tornado crossed the exact same corridor as the 1999 F5, engineers were able to compare new wind-resistant building codes and above-ground safe rooms—leading Moore to become the first city in the U.S. to require residential storm shelters or reinforced roofs in new homes!',
      safetyLesson:
        'Storm shelters and reinforced building codes work! Thousands of residents rode out 210 mph winds safely in backyard and garage storm shelters.',
      timeline: [
        {
          time: '2:56 PM CDT',
          title: 'Touchdown West of Newcastle, OK',
          detail: 'Touches down in McClain County and widens to a half-mile across within 4 minutes.',
          efAtMoment: 3,
        },
        {
          time: '3:05 PM CDT',
          title: 'Crossing the Canadian River into Cleveland County',
          detail: 'Expands into a massive 1.3-mile-wide wedge as it crosses the river and Interstate 44.',
          efAtMoment: 4,
        },
        {
          time: '3:16 PM CDT',
          title: 'Peak EF5 Intensity Across Moore & I-35',
          detail: 'Reaches 210 mph winds and 2,288 yards wide as it crosses Interstate 35 in central Moore.',
          efAtMoment: 5,
        },
        {
          time: '3:35 PM CDT',
          title: 'Rope-Out Near Lake Stanley Draper',
          detail: 'Shrinks into a dramatic looping white rope tornado east of Moore before lifting.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Followed nearly the exact same path across Newcastle and Moore as the famous 1999 tornado, growing to 1.3 miles wide under live TV helicopter cameras.',
    funFact:
      'After this storm, the city of Moore passed the strongest tornado-resistant residential building code in American history!',
    path: [
      { x: -32, z: 10, lat: 35.282, lon: -97.638, landmark: 'West of Newcastle (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 450 },
      { x: -12, z: 4, lat: 35.308, lon: -97.562, landmark: 'Canadian River & I-44 Crossing', intensityScale: 1.15, widthYardsAtPoint: 1850 },
      { x: 10, z: -2, lat: 35.332, lon: -97.485, landmark: 'Central Moore & I-35 (1.3 Mi Wide!)', intensityScale: 1.3, widthYardsAtPoint: 2288 },
      { x: 30, z: -8, lat: 35.342, lon: -97.392, landmark: 'West of Lake Stanley Draper (Lift)', intensityScale: 0.5, widthYardsAtPoint: 250 },
    ],
  },
  {
    id: 'hackleburg-2011',
    name: 'Hackleburg–Phil Campbell',
    nickname: 'The 132-Mile Alabama Express',
    date: 'April 27, 2011',
    state: 'AL • TN',
    region: 'Marion, Franklin & Limestone Counties, AL',
    efRating: 5,
    maxWindMph: 210,
    widthYards: 2200,
    lengthMiles: 132,
    durationMinutes: 155,
    centerGeo: { lat: 34.48, lon: -87.42 },
    mapZoom: 10,
    stormType: 'Long-Track Super Outbreak EF5',
    majorHighways: ['US-43', 'AL-172', 'AL-157', 'I-65', 'US-72'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KHTX',
      stationName: 'Huntsville / Hytop, AL',
      utcTimestamps: [
        '2011-04-27T19:55:00Z',
        '2011-04-27T20:25:00Z',
        '2011-04-27T20:55:00Z',
        '2011-04-27T21:25:00Z',
      ],
      radarHistoryNote:
        'Huntsville NEXRAD (KHTX) tracked this supercell racing northeast at 60–70 mph for two and a half hours across all of northern Alabama into Tennessee!',
    },
    dossier: {
      categoryBadge: 'Longest EF5 Track of 2011 Super Outbreak',
      meteorologicalSetup:
        'Fuelled by a 100-knot mid-level jet streak during the afternoon wave of the April 27, 2011 Super Outbreak, this supercell stayed locked to a warm front across northern Alabama for 132 miles.',
      scientificLegacy:
        'Maintained EF4–EF5 intensity for an astonishing 100+ continuous miles while traveling at highway speeds (60–70 mph), demonstrating how strong low-level wind shear prevents a supercell from choking off its own updraft.',
      safetyLesson:
        'Fast-moving tornadoes traveling at 65 mph cover more than a mile every single minute—take shelter the second a Tornado Warning sounds!',
      timeline: [
        {
          time: '2:30 PM CDT',
          title: 'Touchdown in Marion County, AL',
          detail: 'Touches down southwest of Hamilton and rapidly intensifies to EF5 as it approaches Hackleburg.',
          efAtMoment: 4,
        },
        {
          time: '2:52 PM CDT',
          title: 'Peak EF5 Wedge Across Hackleburg & Phil Campbell',
          detail: 'Expands to 1.25 miles wide with 210 mph winds along US-43.',
          efAtMoment: 5,
        },
        {
          time: '3:45 PM CDT',
          title: 'Crossing Mount Hope & Lawrence County',
          detail: 'Continues at 65 mph across the Tennessee Valley plains toward Athens and Tanner.',
          efAtMoment: 5,
        },
        {
          time: '5:05 PM CDT',
          title: 'Crossing Into Franklin County, TN',
          detail: 'Crosses Interstate 65 and the Tennessee state line before finally lifting near Huntland, TN after 132 miles.',
          efAtMoment: 3,
        },
      ],
    },
    summary:
      'Traveled an incredible 132 miles across northern Alabama into Tennessee during the 2011 Super Outbreak, racing along at 60 to 70 mph!',
    funFact:
      'It stayed at violent EF4 to EF5 strength for over 100 miles in a row—longer than almost any modern tornado on radar!',
    path: [
      { x: -40, z: 24, lat: 34.18, lon: -87.98, landmark: 'SW of Hackleburg, AL (Touchdown)', intensityScale: 0.75, widthYardsAtPoint: 700 },
      { x: -16, z: 10, lat: 34.31, lon: -87.75, landmark: 'Hackleburg & Phil Campbell, AL', intensityScale: 1.3, widthYardsAtPoint: 2200 },
      { x: 10, z: -6, lat: 34.58, lon: -87.22, landmark: 'Mount Hope & Moulton Corridor', intensityScale: 1.2, widthYardsAtPoint: 1800 },
      { x: 38, z: -24, lat: 34.92, lon: -86.68, landmark: 'Tanner, AL & I-65 Crossing', intensityScale: 1.15, widthYardsAtPoint: 1400 },
    ],
  },
  {
    id: 'smithville-2011',
    name: 'Smithville Rocket Wedge',
    nickname: 'The Fastest-Intensifying EF5',
    date: 'April 27, 2011',
    state: 'MS • AL',
    region: 'Monroe County, MS to Marion County, AL',
    efRating: 5,
    maxWindMph: 205,
    widthYards: 1320,
    lengthMiles: 37.3,
    durationMinutes: 41,
    centerGeo: { lat: 34.08, lon: -88.36 },
    mapZoom: 11,
    stormType: 'Ultra-Violent Fast-Moving Cone/Wedge',
    majorHighways: ['MS-25', 'US-278', 'MS-23', 'Shottsville Rd'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KGWX',
      stationName: 'Columbus Air Force Base, MS',
      utcTimestamps: [
        '2011-04-27T18:35:00Z',
        '2011-04-27T18:45:00Z',
        '2011-04-27T18:55:00Z',
      ],
      radarHistoryNote:
        'Situated just 16 miles from Columbus AFB NEXRAD (KGWX), radar scanned the very base of the funnel and clocked a debris ball rising 20,000 feet in under 3 minutes!',
    },
    dossier: {
      categoryBadge: 'Fastest Touchdown-to-EF5 Spin-Up',
      meteorologicalSetup:
        'Formed along the Tombigbee River Waterway in northeast Mississippi during the April 27, 2011 Super Outbreak, just 16 miles north of the KGWX Doppler radar dome.',
      scientificLegacy:
        'Went from initial touchdown to full EF5 intensity in less than 3 miles! Because it passed so close to the KGWX radar site, scientists captured some of the lowest-altitude WSR-88D velocity scans ever recorded.',
      safetyLesson:
        'Tornadoes don’t always take 20 minutes to grow strong—some spin up to maximum power within 2 minutes of touching the ground!',
      timeline: [
        {
          time: '1:42 PM CDT',
          title: 'Touchdown Near the Tennessee-Tombigbee Waterway',
          detail: 'Touches down 3 miles southwest of Smithville, MS and explodes to EF5 strength almost instantaneously.',
          efAtMoment: 4,
        },
        {
          time: '1:47 PM CDT',
          title: 'Crossing Highway 25 & Smithville Water Tower',
          detail: 'Races through Smithville at 63 mph as a 3/4-mile-wide wedge, denting the town’s elevated steel water tower with flying debris!',
          efAtMoment: 5,
        },
        {
          time: '2:00 PM CDT',
          title: 'Crossing the Alabama State Line Near Shottsville',
          detail: 'Charges across forested hills into Marion County, Alabama at over 60 mph.',
          efAtMoment: 4,
        },
        {
          time: '2:23 PM CDT',
          title: 'Lift Near Hodges, AL',
          detail: 'Lifts after 37.3 miles—and the same supercell immediately drops the Hackleburg EF5 just 7 minutes later!',
          efAtMoment: 2,
        },
      ],
    },
    summary:
      'Exploded from touchdown to full 205+ mph EF5 strength in less than 3 minutes as it raced along Highway 25 in Mississippi at 63 mph!',
    funFact:
      'Seven minutes after this tornado lifted, the exact same thunderstorm dropped the 132-mile Hackleburg EF5 tornado!',
    path: [
      { x: -34, z: 20, lat: 34.042, lon: -88.435, landmark: 'Tombigbee Waterway (Touchdown)', intensityScale: 0.85, widthYardsAtPoint: 400 },
      { x: -12, z: 8, lat: 34.069, lon: -88.398, landmark: 'Smithville, MS & Hwy 25', intensityScale: 1.35, widthYardsAtPoint: 1320 },
      { x: 14, z: -8, lat: 34.185, lon: -88.125, landmark: 'Shottsville, AL State Line', intensityScale: 1.15, widthYardsAtPoint: 1100 },
      { x: 34, z: -20, lat: 34.31, lon: -87.92, landmark: 'West of Hodges, AL (Lift)', intensityScale: 0.55, widthYardsAtPoint: 350 },
    ],
  },
  {
    id: 'mayfield-2021',
    name: 'Western KY Quad-State Giant',
    nickname: 'The 165-Mile December Night Express',
    date: 'December 10, 2021',
    state: 'TN • KY',
    region: 'Graves, Hopkins & Muhlenberg Counties, KY',
    efRating: 4,
    maxWindMph: 190,
    widthYards: 2640,
    lengthMiles: 165.6,
    durationMinutes: 178,
    centerGeo: { lat: 36.98, lon: -88.05 },
    mapZoom: 10,
    stormType: 'Long-Track Nocturnal Winter Wedge',
    majorHighways: ['I-69', 'US-45', 'KY-80', 'Western KY Parkway'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KPAH',
      stationName: 'Paducah National Weather Service, KY',
      utcTimestamps: [
        '2021-12-11T03:15:00Z',
        '2021-12-11T03:35:00Z',
        '2021-12-11T04:05:00Z',
        '2021-12-11T04:45:00Z',
      ],
      radarHistoryNote:
        'Paducah NEXRAD (KPAH) tracked a debris ball so huge and high (30,000+ ft) that radar continued detecting falling leaves and insulation 60 miles downstream!',
    },
    dossier: {
      categoryBadge: 'Longest Modern Winter Tornado Track',
      meteorologicalSetup:
        'Unseasonably warm 75°F air surged up the Mississippi River Valley on December 10, 2021, colliding with a powerful winter jet stream to produce a supercell that tracked for over 250 miles across 4 states.',
      scientificLegacy:
        'Became the longest continuous tornado track of the modern Doppler radar era at 165.6 miles across Northwest Tennessee and Western Kentucky, staying on the ground for nearly 3 hours at night!',
      safetyLesson:
        'Tornado season isn’t just in the spring—when warm air moves north in November or December, winter supercells can be just as strong as May storms.',
      timeline: [
        {
          time: '8:54 PM CST',
          title: 'Touchdown in Obion County, TN',
          detail: 'Touches down near Woodland Mills, TN and crosses the Kentucky state line into Fulton and Hickman Counties.',
          efAtMoment: 3,
        },
        {
          time: '9:26 PM CST',
          title: '1.5-Mile Wedge Crosses Mayfield, KY & US-45',
          detail: 'Reaches 190 mph EF4 intensity and 1.5 miles wide while illuminated by continuous nocturnal lightning flashes.',
          efAtMoment: 4,
        },
        {
          time: '10:15 PM CST',
          title: 'Crossing Kentucky Lake & Land Between the Lakes',
          detail: 'Roars across both Kentucky Lake and Lake Barkley into Lyon and Caldwell Counties.',
          efAtMoment: 4,
        },
        {
          time: '11:00 PM CST',
          title: 'Dawson Springs & Bremen, KY Corridor',
          detail: 'Maintains violent EF4 winds over 100 miles into its lifespan before finally lifting in Breckinridge County at 11:52 PM.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'Stayed on the ground for nearly 3 hours on a December night, traveling 165.6 miles across Tennessee and Western Kentucky at up to 1.5 miles wide!',
    funFact:
      'A family photo lifted from Dawson Springs, Kentucky was carried by the upper-level jet stream 130 miles away into Indiana!',
    path: [
      { x: -40, z: 22, lat: 36.58, lon: -89.02, landmark: 'Fulton & Hickman Co, KY (Touchdown)', intensityScale: 0.75, widthYardsAtPoint: 800 },
      { x: -18, z: 10, lat: 36.742, lon: -88.636, landmark: 'Mayfield, KY & I-69 Corridor', intensityScale: 1.3, widthYardsAtPoint: 2200 },
      { x: 6, z: -4, lat: 37.01, lon: -88.08, landmark: 'Kentucky Lake & Princeton, KY', intensityScale: 1.25, widthYardsAtPoint: 2640 },
      { x: 38, z: -22, lat: 37.175, lon: -87.59, landmark: 'Dawson Springs & Bremen, KY', intensityScale: 1.2, widthYardsAtPoint: 1800 },
    ],
  },
  {
    id: 'hallam-2004',
    name: 'Hallam 2.5-Mile Wedge',
    nickname: 'The Nebraska Prairie Colossus',
    date: 'May 22, 2004',
    state: 'Nebraska',
    region: 'Saline, Gage & Lancaster Counties, NE',
    efRating: 4,
    maxWindMph: 200,
    widthYards: 4400,
    lengthMiles: 52,
    durationMinutes: 100,
    centerGeo: { lat: 40.538, lon: -96.785 },
    mapZoom: 11,
    stormType: 'Giant High-Plains Wedge',
    majorHighways: ['US-77', 'NE-41', 'NE-33', 'S 68th St'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KOAX',
      stationName: 'Omaha / Valley National Weather Service, NE',
      utcTimestamps: [
        '2004-05-23T00:15:00Z',
        '2004-05-23T00:35:00Z',
        '2004-05-23T00:55:00Z',
      ],
      radarHistoryNote:
        'Omaha NEXRAD (KOAX) documented a massive 2.5-mile-wide hook echo that held the world width record for 9 years until El Reno 2013!',
    },
    dossier: {
      categoryBadge: '2nd Widest Tornado in World History (2.5 Mi)',
      meteorologicalSetup:
        'A warm front draped south of Lincoln, Nebraska focused extreme low-level wind shear and moisture on the evening of May 22, 2004.',
      scientificLegacy:
        'At 2.5 miles (4,400 yards) wide near Hallam, Nebraska, this storm shattered all previous tornado width records and held the #1 world record for 9 years until the 2.6-mile El Reno tornado in 2013!',
      safetyLesson:
        'A 2.5-mile-wide tornado is so wide that from the ground it doesn’t look like a cone at all—it looks like the entire western horizon has turned black!',
      timeline: [
        {
          time: '6:30 PM CDT',
          title: 'Touchdown in Saline County, NE',
          detail: 'Touches down near Daykin, Nebraska and tracks east-northeast across open farmland.',
          efAtMoment: 2,
        },
        {
          time: '7:15 PM CDT',
          title: 'Rapid Expansion Approaching Wilber & Clatonia',
          detail: 'Widens past 1.5 miles across as it approaches the Gage/Lancaster county border.',
          efAtMoment: 4,
        },
        {
          time: '7:35 PM CDT',
          title: '2.5-Mile Width Peak at Hallam & US-77',
          detail: 'Expands to an astonishing 2.5 miles (4,400 yards) wide as it crosses Hallam and US Highway 77!',
          efAtMoment: 4,
        },
        {
          time: '8:10 PM CDT',
          title: 'Weakening Near Palmyra, NE',
          detail: 'Gradually shrinks and lifts east of Bennet and Palmyra after a 52-mile journey.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'Expanded to an astonishing 2.5 miles (4,400 yards) wide across the Nebraska prairies—holding the world record for widest tornado for 9 years!',
    funFact:
      'Only one tornado in history (El Reno at 2.6 miles) has ever been wider than the 2.5-mile Hallam tornado!',
    path: [
      { x: -36, z: 14, lat: 40.42, lon: -97.12, landmark: 'Saline County, NE (Touchdown)', intensityScale: 0.6, widthYardsAtPoint: 500 },
      { x: -12, z: 4, lat: 40.538, lon: -96.785, landmark: 'Hallam, NE (2.5 Miles Wide!)', intensityScale: 1.35, widthYardsAtPoint: 4400 },
      { x: 14, z: -4, lat: 40.58, lon: -96.65, landmark: 'US-77 Highway & Cortland Corridor', intensityScale: 1.2, widthYardsAtPoint: 3200 },
      { x: 36, z: -14, lat: 40.68, lon: -96.38, landmark: 'Palmyra, NE (Lift)', intensityScale: 0.5, widthYardsAtPoint: 450 },
    ],
  },
  {
    id: 'andover-1991',
    name: '1991 Andover Kansas F5',
    nickname: 'The Classic Tornado Alley Chaser Icon',
    date: 'April 26, 1991',
    state: 'Kansas',
    region: 'Sedgwick & Butler Counties, KS',
    efRating: 5,
    maxWindMph: 260,
    widthYards: 880,
    lengthMiles: 46,
    durationMinutes: 70,
    centerGeo: { lat: 37.685, lon: -97.135 },
    mapZoom: 11,
    stormType: 'High-Contrast Classic Cone/Stovepipe',
    majorHighways: ['I-35 (Kansas Turnpike)', 'US-54', 'KS-96', 'Andover Rd'],
    nexrad: {
      hasDigitalNexrad: false,
      stationId: 'KICT (Pre-88D)',
      stationName: 'Wichita Weather Radar (1991)',
      utcTimestamps: ['1991-04-26T22:50:00Z'],
      radarHistoryNote:
        'Occurred in 1991 right as the very first NEXRAD prototypes were being tested in Oklahoma—making it one of the most filmed high-contrast stovepipe F5s in history!',
    },
    dossier: {
      categoryBadge: 'Most Famous High-Contrast F5 Cone',
      meteorologicalSetup:
        'A textbook Great Plains dryline setup on April 26, 1991 triggered a chain of sunlit supercells from Oklahoma across Wichita and Andover, Kansas.',
      scientificLegacy:
        'Because the sun came out behind the rear-flank downdraft, storm chasers and news crews captured crystal-clear video of a towering, sunlit stovepipe F5 crossing the Kansas Turnpike (I-35) and McConnell Air Force Base.',
      safetyLesson:
        'Highway overpasses are NOT safe tornado shelters—winds actually speed up underneath bridge girders like a wind tunnel. Always seek a sturdy building or basement!',
      timeline: [
        {
          time: '5:50 PM CDT',
          title: 'Touchdown Near Clearwater, KS',
          detail: 'Touches down southwest of Wichita and tracks northeast toward Haysville.',
          efAtMoment: 2,
        },
        {
          time: '6:15 PM CDT',
          title: 'Crossing McConnell Air Force Base',
          detail: 'Intensifies into a roaring F4 stovepipe as it crosses the runway at McConnell AFB on the southeast edge of Wichita.',
          efAtMoment: 4,
        },
        {
          time: '6:25 PM CDT',
          title: 'Peak F5 Intensity at Andover & US-54',
          detail: 'Reaches full F5 power (260+ mph) and a half-mile width across Andover Road.',
          efAtMoment: 5,
        },
        {
          time: '7:00 PM CDT',
          title: 'Kansas Turnpike (I-35) & El Dorado Rope-Out',
          detail: 'Crosses the Kansas Turnpike in full view of cameras before roping out near El Dorado Lake.',
          efAtMoment: 2,
        },
      ],
    },
    summary:
      'One of the most clearly photographed F5 tornadoes in history—a towering, sunlit stovepipe funnel that crossed McConnell Air Force Base and Andover, Kansas.',
    funFact:
      'At McConnell Air Force Base, the tornado missed a line of B-1B supersonic bombers parked on the tarmac by just a few hundred yards!',
    path: [
      { x: -34, z: 22, lat: 37.52, lon: -97.38, landmark: 'Haysville, KS (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 220 },
      { x: -12, z: 8, lat: 37.625, lon: -97.255, landmark: 'McConnell Air Force Base', intensityScale: 1.15, widthYardsAtPoint: 660 },
      { x: 10, z: -6, lat: 37.69, lon: -97.135, landmark: 'Andover, KS & US-54 (Peak F5)', intensityScale: 1.3, widthYardsAtPoint: 880 },
      { x: 34, z: -22, lat: 37.82, lon: -96.88, landmark: 'El Dorado & Kansas Turnpike (Lift)', intensityScale: 0.5, widthYardsAtPoint: 180 },
    ],
  },
  {
    id: 'greenfield-2024',
    name: 'Greenfield Iowa EF4',
    nickname: 'The Multi-Vortex Turbine Smasher',
    date: 'May 21, 2024',
    state: 'Iowa',
    region: 'Page, Adams & Adair Counties, IA',
    efRating: 4,
    maxWindMph: 185,
    widthYards: 1600,
    lengthMiles: 44,
    durationMinutes: 48,
    centerGeo: { lat: 41.18, lon: -94.62 },
    mapZoom: 11,
    stormType: 'Intense Multi-Vortex Supercell',
    majorHighways: ['IA-92', 'IA-25', 'US-34', 'US-71'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KDMX',
      stationName: 'Des Moines, IA',
      utcTimestamps: [
        '2024-05-21T20:05:00Z',
        '2024-05-21T20:18:00Z',
        '2024-05-21T20:30:00Z',
        '2024-05-21T20:38:00Z',
        '2024-05-21T20:45:00Z',
      ],
      radarHistoryNote:
        'KDMX NEXRAD radar tracked a razor-sharp hook echo and intense Tornadic Debris Signature (TDS) straight into Greenfield!',
    },
    dossier: {
      categoryBadge: '2024 DOW Extreme Wind Study',
      meteorologicalSetup:
        'A fast-moving spring trough over the Upper Midwest collided with rich Gulf moisture, producing explosive supercells across southwest Iowa with extreme low-level wind shear.',
      scientificLegacy:
        'Doppler on Wheels (DOW) mobile radar intercepted the tornado near Greenfield and recorded extreme brief sub-vortex gusts above 300 mph just above the ground—some of the highest mobile radar wind speeds ever sampled.',
      safetyLesson:
        'Fast-moving 45+ mph tornadoes can cross an entire county in minutes; having NOAA Weather Radio or phone alerts turned on gives critical extra lead time.',
      timeline: [
        {
          time: '2:57 PM CDT',
          title: 'Touchdown Near Villisca, IA',
          detail: 'Forms south-southeast of Villisca and races northeast across rolling Iowa farmland.',
          efAtMoment: 2,
        },
        {
          time: '3:20 PM CDT',
          title: 'Wind Farm & Multiple Sub-Vortices',
          detail: 'Produces dramatic dancing suction vortices as it sweeps past giant wind turbines in Adair County.',
          efAtMoment: 4,
        },
        {
          time: '3:36 PM CDT',
          title: 'Peak EF4 Impact in Greenfield',
          detail: 'Strikes Greenfield along IA-92 and IA-25 at peak intensity before lifting northeast of town at 3:45 PM.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'A fast-moving 2024 Iowa EF4 famous for dramatic dancing sub-vortices around wind turbines and extreme Doppler on Wheels radar wind measurements.',
    funFact:
      'Mobile Doppler on Wheels radar measured brief sub-vortex gusts over 300 mph inside this storm just above the Iowa prairie!',
    path: [
      { x: -34, z: 26, lat: 40.8866, lon: -94.9571, landmark: 'Villisca, IA (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 440 },
      { x: -12, z: 10, lat: 41.06, lon: -94.75, landmark: 'Corning / Nodaway Valley', intensityScale: 1.0, widthYardsAtPoint: 1100 },
      { x: 14, z: -10, lat: 41.305, lon: -94.46, landmark: 'Greenfield, IA (Peak EF4)', intensityScale: 1.25, widthYardsAtPoint: 1600 },
      { x: 30, z: -24, lat: 41.337, lon: -94.3825, landmark: 'NE of Greenfield (Lift)', intensityScale: 0.5, widthYardsAtPoint: 260 },
    ],
  },
  {
    id: 'elkhorn-2024',
    name: 'Elkhorn–Omaha EF4',
    nickname: 'The Nebraska Metro Supercell',
    date: 'April 26, 2024',
    state: 'Nebraska / Iowa',
    region: 'Douglas & Washington Counties, NE',
    efRating: 4,
    maxWindMph: 170,
    widthYards: 1900,
    lengthMiles: 32,
    durationMinutes: 61,
    centerGeo: { lat: 41.34, lon: -96.22 },
    mapZoom: 11,
    stormType: 'Classic Multi-Vortex Wedge',
    majorHighways: ['US-275', 'NE-31', 'US-30', 'I-29'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KOAX',
      stationName: 'Omaha (Valley), NE',
      utcTimestamps: [
        '2024-04-26T20:32:00Z',
        '2024-04-26T20:48:00Z',
        '2024-04-26T21:02:00Z',
        '2024-04-26T21:18:00Z',
        '2024-04-26T21:30:00Z',
      ],
      radarHistoryNote:
        'KOAX radar sat only miles away from the Elkhorn track, capturing ultra-high-resolution views of the hook echo and debris ball!',
    },
    dossier: {
      categoryBadge: '2024 Plains Metro Outbreak',
      meteorologicalSetup:
        'A textbook Plains dryline and warm front intersection ignited discrete, photogenic supercells across eastern Nebraska during peak afternoon heating.',
      scientificLegacy:
        'Because it occurred in broad daylight right next to the Omaha NWS radar (KOAX), meteorologists and storm chasers captured extraordinary dual-pol radar and multi-vortex video.',
      safetyLesson:
        'Basements and lowest-floor interior rooms saved hundreds of lives as this 1.1-mile-wide tornado crossed suburban neighborhoods.',
      timeline: [
        {
          time: '3:30 PM CDT',
          title: 'Touchdown Near Yutan, NE',
          detail: 'Forms southeast of Yutan and crosses the Platte River Valley into western Douglas County.',
          efAtMoment: 2,
        },
        {
          time: '3:52 PM CDT',
          title: 'Elkhorn & Waterloo Wedge',
          detail: 'Expands to 1,900 yards wide as it crosses US-275 and impacts Elkhorn neighborhoods.',
          efAtMoment: 4,
        },
        {
          time: '4:15 PM CDT',
          title: 'Missouri River Crossing into Iowa',
          detail: 'Crosses Blair/Bennington corridor and the Missouri River before lifting near Modale, IA at 4:31 PM.',
          efAtMoment: 3,
        },
      ],
    },
    summary:
      'A massive 1.1-mile-wide daylight wedge tornado that tore across Elkhorn and northern Omaha before crossing the Missouri River into Iowa.',
    funFact:
      'The Omaha NWS radar dome (KOAX) was so close to this tornado that it scanned the funnel at almost tree-top level!',
    path: [
      { x: -30, z: 26, lat: 41.1999, lon: -96.3267, landmark: 'Yutan / Platte River (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 420 },
      { x: -8, z: 8, lat: 41.285, lon: -96.235, landmark: 'Elkhorn, NE (Peak EF4)', intensityScale: 1.25, widthYardsAtPoint: 1900 },
      { x: 12, z: -10, lat: 41.43, lon: -96.14, landmark: 'Bennington / Blair Hwy', intensityScale: 1.05, widthYardsAtPoint: 1350 },
      { x: 30, z: -26, lat: 41.5929, lon: -96.0448, landmark: 'Modale, IA (Lift)', intensityScale: 0.5, widthYardsAtPoint: 300 },
    ],
  },
  {
    id: 'rolling-fork-2023',
    name: 'Rolling Fork–Silver City',
    nickname: 'The Delta Night Wedge',
    date: 'March 24, 2023',
    state: 'Mississippi',
    region: 'Sharkey & Humphreys Counties, MS',
    efRating: 4,
    maxWindMph: 195,
    widthYards: 1320,
    lengthMiles: 59,
    durationMinutes: 71,
    centerGeo: { lat: 32.96, lon: -90.78 },
    mapZoom: 11,
    stormType: 'Long-Track Nocturnal Supercell',
    majorHighways: ['US-61', 'MS-14', 'US-49W', 'MS-12'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KDGX',
      stationName: 'Jackson / Brandon, MS',
      utcTimestamps: [
        '2023-03-25T00:57:00Z',
        '2023-03-25T01:10:00Z',
        '2023-03-25T01:25:00Z',
        '2023-03-25T01:45:00Z',
        '2023-03-25T02:05:00Z',
      ],
      radarHistoryNote:
        'KDGX radar lofted debris over 30,000 feet into the sky—one of the tallest tornadic debris balls ever observed in Dixie Alley!',
    },
    dossier: {
      categoryBadge: 'Dixie Alley Nocturnal Wedge',
      meteorologicalSetup:
        'Warm, humid Mississippi Delta air surged northward ahead of a powerful spring cold front, creating a high-shear, nocturnal tornado environment.',
      scientificLegacy:
        'Dual-polarization radar detected a towering Tornadic Debris Signature reaching above 30,000 feet, alerting forecasters to extreme EF4 intensity in the dark.',
      safetyLesson:
        'Nocturnal Dixie Alley tornadoes move at 50+ mph in the dark; having a loud, battery-backed weather alert is essential when sleeping.',
      timeline: [
        {
          time: '7:57 PM CDT',
          title: 'Touchdown Near Rolling Fork, MS',
          detail: 'Touches down southwest of Rolling Fork and rapidly intensifies along US-61.',
          efAtMoment: 4,
        },
        {
          time: '8:15 PM CDT',
          title: 'Midnight & Silver City Crossing',
          detail: 'Continues northeast across flat Mississippi Delta farmland toward Silver City.',
          efAtMoment: 4,
        },
        {
          time: '9:08 PM CDT',
          title: 'Lift Near Tchula, MS',
          detail: 'Dissipates after carving a 59.4-mile path across four Mississippi counties.',
          efAtMoment: 2,
        },
      ],
    },
    summary:
      'A violent 59-mile nighttime tornado across the flat Mississippi Delta whose radar debris ball towered more than 30,000 feet into the storm.',
    funFact:
      'Dual-pol weather radar spotted debris from this tornado lifted higher than cruising commercial airliners!',
    path: [
      { x: -34, z: 26, lat: 32.885, lon: -90.92, landmark: 'SW of Rolling Fork (Touchdown)', intensityScale: 0.85, widthYardsAtPoint: 700 },
      { x: -14, z: 10, lat: 32.906, lon: -90.878, landmark: 'Rolling Fork, MS (Peak EF4)', intensityScale: 1.25, widthYardsAtPoint: 1320 },
      { x: 12, z: -10, lat: 33.095, lon: -90.495, landmark: 'Silver City, MS', intensityScale: 1.1, widthYardsAtPoint: 1050 },
      { x: 34, z: -26, lat: 33.185, lon: -90.22, landmark: 'Tchula, MS (Lift)', intensityScale: 0.55, widthYardsAtPoint: 320 },
    ],
  },
  {
    id: 'el-reno-piedmont-2011',
    name: 'El Reno–Piedmont 2011',
    nickname: 'The Oil-Rig Toppling EF5',
    date: 'May 24, 2011',
    state: 'Oklahoma',
    region: 'Canadian & Kingfisher Counties, OK',
    efRating: 5,
    maxWindMph: 210,
    widthYards: 1760,
    lengthMiles: 63,
    durationMinutes: 104,
    centerGeo: { lat: 35.62, lon: -97.82 },
    mapZoom: 11,
    stormType: 'Violent Long-Track Supercell',
    majorHighways: ['I-40', 'US-81', 'OK-3', 'OK-74'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KTLX',
      stationName: 'Oklahoma City (Twin Lakes), OK',
      utcTimestamps: [
        '2011-05-24T20:55:00Z',
        '2011-05-24T21:18:00Z',
        '2011-05-24T21:42:00Z',
        '2011-05-24T22:05:00Z',
        '2011-05-24T22:30:00Z',
      ],
      radarHistoryNote:
        'KTLX radar tracked this violent EF5 for 104 minutes as it crossed almost the exact same Canadian County corridor later hit in 2013!',
    },
    dossier: {
      categoryBadge: '2011 Super Outbreak Sequel',
      meteorologicalSetup:
        'Just two days after the Joplin EF5, another powerhouse spring storm system unloaded extreme instability and wind shear across central Oklahoma.',
      scientificLegacy:
        'Rated EF5 after rolling a 1.9-million-pound oil drilling rig near Calumet/El Reno and scouring pavement and soil across rural Canadian County.',
      safetyLesson:
        'Even if a town was hit before, another supercell can follow the exact same highway corridor years—or even days—later.',
      timeline: [
        {
          time: '3:51 PM CDT',
          title: 'Touchdown Near Hinton, OK',
          detail: 'Forms near I-40 and rapidly grows into a violent cone moving northeast toward Calumet.',
          efAtMoment: 3,
        },
        {
          time: '4:25 PM CDT',
          title: 'El Reno / Calumet EF5 Corridor',
          detail: 'Reaches 1 mile wide and topples a massive 1.9-million-pound oil drilling rig.',
          efAtMoment: 5,
        },
        {
          time: '5:05 PM CDT',
          title: 'Piedmont & Guthrie Track',
          detail: 'Sweeps across Piedmont and Guthrie before finally lifting at 5:35 PM after 63 miles.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'Two years before the 2013 El Reno giant, this 2011 EF5 carved a 63-mile path through El Reno and Piedmont—strong enough to topple a 1.9-million-pound oil rig!',
    funFact:
      'This 2011 EF5 rolled a 1.9-million-pound oil drilling rig—one of the heaviest objects ever moved by a tornado!',
    path: [
      { x: -34, z: 26, lat: 35.47, lon: -98.28, landmark: 'Hinton / I-40 (Touchdown)', intensityScale: 0.7, widthYardsAtPoint: 450 },
      { x: -14, z: 10, lat: 35.575, lon: -97.99, landmark: 'El Reno / Calumet (Peak EF5)', intensityScale: 1.3, widthYardsAtPoint: 1760 },
      { x: 10, z: -8, lat: 35.642, lon: -97.746, landmark: 'Piedmont, OK', intensityScale: 1.15, widthYardsAtPoint: 1320 },
      { x: 34, z: -26, lat: 35.875, lon: -97.42, landmark: 'Guthrie / I-35 (Lift)', intensityScale: 0.55, widthYardsAtPoint: 320 },
    ],
  },
  {
    id: 'rochelle-2015',
    name: 'Rochelle–Fairdale EF4',
    nickname: 'The Northern Illinois Wedge',
    date: 'April 9, 2015',
    state: 'Illinois',
    region: 'Ogle & DeKalb Counties, IL',
    efRating: 4,
    maxWindMph: 200,
    widthYards: 700,
    lengthMiles: 30,
    durationMinutes: 45,
    centerGeo: { lat: 41.98, lon: -89.02 },
    mapZoom: 11,
    stormType: 'Fast-Moving Midwest Wedge',
    majorHighways: ['I-39', 'I-88', 'IL-64', 'IL-72'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KLOT',
      stationName: 'Chicago / Romeoville, IL',
      utcTimestamps: [
        '2015-04-09T23:55:00Z',
        '2015-04-10T00:08:00Z',
        '2015-04-10T00:18:00Z',
        '2015-04-10T00:28:00Z',
        '2015-04-10T00:38:00Z',
      ],
      radarHistoryNote:
        'KLOT Chicago radar tracked a textbook hook echo and debris ball racing across I-39 near Rochelle and Fairdale!',
    },
    dossier: {
      categoryBadge: 'Midwest Great Lakes EF4',
      meteorologicalSetup:
        'A sharp spring warm front lifted across northern Illinois, pairing strong jet-stream winds with warm Midwest moisture to produce a rare violent northern Illinois wedge.',
      scientificLegacy:
        'Rated high-end EF4 (200 mph estimated) after crossing I-39 and striking Fairdale, reminding forecasters that violent wedges aren’t limited to Oklahoma and Kansas.',
      safetyLesson:
        'Even in northern states like Illinois, spring supercells can produce fast-moving EF4 tornadoes—always take Tornado Warnings seriously.',
      timeline: [
        {
          time: '6:54 PM CDT',
          title: 'Touchdown Near Ashton, IL',
          detail: 'Touches down southwest of Rochelle and rapidly widens into a dark wedge.',
          efAtMoment: 2,
        },
        {
          time: '7:09 PM CDT',
          title: 'Crosses I-39 North of Rochelle',
          detail: 'Reaches 700 yards wide and 200 mph peak intensity as it crosses Interstate 39.',
          efAtMoment: 4,
        },
        {
          time: '7:20 PM CDT',
          title: 'Fairdale & Belvidere Rope-Out',
          detail: 'Strikes Fairdale along IL-72 before weakening and lifting at 7:39 PM.',
          efAtMoment: 4,
        },
      ],
    },
    summary:
      'A rare high-end EF4 wedge tornado in northern Illinois that crossed Interstate 39 near Rochelle and swept through Fairdale at dusk.',
    funFact:
      'At 200 mph, this storm was just 1 mph shy of EF5 intensity—proving big wedges can happen right near the Great Lakes!',
    path: [
      { x: -32, z: 24, lat: 41.86, lon: -89.22, landmark: 'Ashton, IL (Touchdown)', intensityScale: 0.65, widthYardsAtPoint: 280 },
      { x: -10, z: 8, lat: 41.955, lon: -89.055, landmark: 'Rochelle / I-39 (Peak EF4)', intensityScale: 1.2, widthYardsAtPoint: 700 },
      { x: 14, z: -10, lat: 42.101, lon: -88.918, landmark: 'Fairdale, IL (IL-72)', intensityScale: 1.15, widthYardsAtPoint: 640 },
      { x: 32, z: -24, lat: 42.22, lon: -88.78, landmark: 'Belvidere South (Lift)', intensityScale: 0.45, widthYardsAtPoint: 200 },
    ],
  },
  {
    id: 'salt-lake-1999',
    name: 'Salt Lake City F2',
    nickname: 'The Mountain Downtown Twister',
    date: 'August 11, 1999',
    state: 'Utah',
    region: 'Salt Lake County, UT',
    efRating: 2,
    maxWindMph: 135,
    widthYards: 150,
    lengthMiles: 4.3,
    durationMinutes: 15,
    centerGeo: { lat: 40.768, lon: -111.895 },
    mapZoom: 12,
    stormType: 'Mountain Valley Urban Tornado',
    majorHighways: ['I-15', 'I-80', 'US-89', 'I-215'],
    nexrad: {
      hasDigitalNexrad: true,
      stationId: 'KMTX',
      stationName: 'Salt Lake City (Promontory Pt), UT',
      utcTimestamps: [
        '1999-08-11T18:40:00Z',
        '1999-08-11T18:44:00Z',
        '1999-08-11T18:48:00Z',
        '1999-08-11T18:52:00Z',
        '1999-08-11T18:55:00Z',
      ],
      radarHistoryNote:
        'KMTX radar on Promontory Point scanned this rare Mountain West tornado sweeping directly through downtown Salt Lake City!',
    },
    dossier: {
      categoryBadge: 'Rare Mountain West Urban Strike',
      meteorologicalSetup:
        'An unusual August upper-level trough interacted with Wasatch Front terrain and Great Salt Lake moisture, spinning up a rare tornado right at the base of the Wasatch Mountains.',
      scientificLegacy:
        'One of the most famous downtown U.S. tornadoes—proving that mountains do NOT block tornadoes when the right wind shear aligns in a valley.',
      safetyLesson:
        'Never assume hills or mountains protect a city from tornadoes; always move to an interior hallway or basement away from glass windows.',
      timeline: [
        {
          time: '12:40 PM MDT',
          title: 'Touchdown Near Delta Center / I-15',
          detail: 'Touches down on the west side of downtown Salt Lake City and intensifies rapidly.',
          efAtMoment: 1,
        },
        {
          time: '12:47 PM MDT',
          title: 'Downtown & Capitol Hill F2 Strike',
          detail: 'Tears through downtown blocks, topples cranes and trees, and climbs toward Memory Grove.',
          efAtMoment: 2,
        },
        {
          time: '12:55 PM MDT',
          title: 'Dissipation in the Wasatch Foothills',
          detail: 'Lifts in the foothills northeast of the Utah State Capitol after a 4.3-mile urban track.',
          efAtMoment: 1,
        },
      ],
    },
    summary:
      'A rare Mountain West urban tornado that shocked meteorologists by sweeping straight through downtown Salt Lake City right beneath the Wasatch Mountains!',
    funFact:
      'Many people think mountains stop tornadoes—this 1999 F2 proved tornadoes can form even in high mountain valleys!',
    path: [
      { x: -24, z: 18, lat: 40.761, lon: -111.918, landmark: 'West Downtown / I-15 (Touchdown)', intensityScale: 0.7, widthYardsAtPoint: 90 },
      { x: -6, z: 4, lat: 40.768, lon: -111.899, landmark: 'Downtown Salt Lake City (Peak F2)', intensityScale: 1.15, widthYardsAtPoint: 150 },
      { x: 10, z: -8, lat: 40.777, lon: -111.886, landmark: 'Capitol Hill / Memory Grove', intensityScale: 1.0, widthYardsAtPoint: 120 },
      { x: 24, z: -18, lat: 40.786, lon: -111.872, landmark: 'Wasatch Foothills (Lift)', intensityScale: 0.45, widthYardsAtPoint: 60 },
    ],
  },
];

export interface EfScaleMetadata {
  ef: number;
  label: string;
  mph: string;
  color: string;
  badge: string;
  kidEffect: string;
}

export const EF_SCALE_GUIDE: EfScaleMetadata[] = [
  {
    ef: 0,
    label: 'EF0 • Gale Spin',
    mph: '65–85 mph',
    color: 'from-emerald-400 to-teal-500',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    kidEffect: 'Snaps small twigs & blows patio umbrellas around!',
  },
  {
    ef: 1,
    label: 'EF1 • Roof Peeler',
    mph: '86–110 mph',
    color: 'from-lime-400 to-green-500',
    badge: 'bg-lime-500/20 text-lime-300 border-lime-400/40',
    kidEffect: 'Peels roof shingles, uproots pine trees & pushes cars!',
  },
  {
    ef: 2,
    label: 'EF2 • House Lifter',
    mph: '111–135 mph',
    color: 'from-yellow-400 to-amber-500',
    badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40',
    kidEffect: 'Lifts roofs off houses & launches farm barns!',
  },
  {
    ef: 3,
    label: 'EF3 • Tower Buster',
    mph: '136–165 mph',
    color: 'from-orange-400 to-amber-600',
    badge: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
    kidEffect: 'Tosses heavy trucks & knocks down steel water towers!',
  },
  {
    ef: 4,
    label: 'EF4 • Super Twister',
    mph: '166–200 mph',
    color: 'from-rose-500 to-red-600',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    kidEffect: 'Flattens whole neighborhoods & sends cars flying!',
  },
  {
    ef: 5,
    label: 'EF5 • Finger of Titan',
    mph: '200+ mph',
    color: 'from-fuchsia-500 to-purple-600',
    badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50',
    kidEffect: 'Unstoppable 300 mph monster! Rips up asphalt & water towers!',
  },
];

export interface StormMediaAttribution {
  heroImageUrl: string;
  heroImageCredit: string;
  dataAttribution: string;
}

const DEFAULT_STORM_MEDIA: StormMediaAttribution = {
  heroImageUrl:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Supercell_Produces_Destructive_Tornado_in_North_Texas_%28CIRA_2024-05-26%29.png/960px-Supercell_Produces_Destructive_Tornado_in_North_Texas_%28CIRA_2024-05-26%29.png',
  heroImageCredit: 'NOAA / CIRA Satellite Archive (Public Domain)',
  dataAttribution:
    'NOAA National Weather Service (NWS) Storm Events Database & Storm Prediction Center (SPC)',
};

const STORM_HERO_MEDIA: Record<string, Partial<StormMediaAttribution>> = {
  'moore-1999': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/1999_Bridge_Creek-Moore_tornado_scar.jpg/960px-1999_Bridge_Creek-Moore_tornado_scar.jpg',
    heroImageCredit: 'NASA Earth Observatory / NOAA (Public Domain)',
  },
  'el-reno-2013': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/12/El_Reno%2C_OK_EF3_Tornado_2013-05-31.jpg',
    heroImageCredit: 'Wikimedia Commons (CC BY-SA 3.0)',
  },
  'joplin-2011': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/2011_Joplin_Tornado_Timeline_-_trimmed.jpg/960px-2011_Joplin_Tornado_Timeline_-_trimmed.jpg',
    heroImageCredit: 'NOAA / NWS Springfield, MO (Public Domain)',
  },
  'tuscaloosa-2011': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/2011_Tuscaloosa_EF4_Tornado_Footage.jpg/960px-2011_Tuscaloosa_EF4_Tornado_Footage.jpg',
    heroImageCredit: 'Wikimedia Commons (CC0 Public Domain)',
  },
  'greensburg-2007': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Greensburg_kansas_tornado.jpg/960px-Greensburg_kansas_tornado.jpg',
    heroImageCredit: 'NOAA / NWS Dodge City, KS (Public Domain)',
  },
  'moore-2013': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/May_20%2C_2013_Moore%2C_Oklahoma_tornado.JPG/960px-May_20%2C_2013_Moore%2C_Oklahoma_tornado.JPG',
    heroImageCredit: 'Wikimedia Commons (CC BY-SA 3.0)',
  },
  'jarrell-1997': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Jarrell_tornado_1997.jpg/960px-Jarrell_tornado_1997.jpg',
    heroImageCredit: 'Wikimedia Commons (CC BY-SA 4.0)',
  },
  'andover-1991': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/1991_Andover_tornado.jpeg/960px-1991_Andover_tornado.jpeg',
    heroImageCredit: 'NOAA / NWS Wichita, KS (Public Domain)',
  },
  'xenia-1974': {
    heroImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/A_tornado_funnel_is_shown_moving_through_Xenia.jpg/960px-A_tornado_funnel_is_shown_moving_through_Xenia.jpg',
    heroImageCredit: 'NOAA Photo Library (Public Domain)',
  },
};

export function getStormMedia(storm: HistoricalTornado): StormMediaAttribution {
  const custom = STORM_HERO_MEDIA[storm.id];
  return {
    heroImageUrl:
      storm.dossier.heroImageUrl ??
      custom?.heroImageUrl ??
      DEFAULT_STORM_MEDIA.heroImageUrl,
    heroImageCredit:
      storm.dossier.heroImageCredit ??
      custom?.heroImageCredit ??
      DEFAULT_STORM_MEDIA.heroImageCredit,
    dataAttribution:
      storm.dossier.dataAttribution ?? DEFAULT_STORM_MEDIA.dataAttribution,
  };
}
