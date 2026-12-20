import React, { useEffect, useRef, useState } from 'react';
import { Canvas, Image, Rect } from '@bucky24/react-canvas';
import useIsBrowser from '@docusaurus/useIsBrowser';

import {
  sortedCoordinates,
  getSelectedLocation,
  getLocationCoordsFromZoneId,
} from './coordinates';
import { SearchBar } from './SearchBar';
import { MapperTabPanel } from './TabPanel/MapperTabPanel';
import SettingsModal from './Settings/SettingsModal';
import './style.css';

import {
  getAreaEncounters,
  getTrainersFromZoneId,
  getZoneIdFromTrainerId,
  getFullTrainerById,
  getAllTrainers,
  getFieldItemsFromZoneID,
  getHiddenItemsFromZoneID,
  getPokemonIdFromName
} from '../../utils/dex';
import {
  getFixedShops,
  getItemPrice,
  getRegularShopItems,
  getScriptItems,
  getFixedShopsItems,
  getHeartScaleShopItems
} from '../../utils/dex/item';
import { getAllItems } from '../../../plugins/pokedex-data-plugin/dex/item';
import {
  getAllGroundEncounters,
  getTimeOfDayEncounters,
  getAllRodEncounters,
  getAllSurfingEncounters,
  getRadarEncounter,
  getSurfingIncenseEncounter,
  getSwarmEncounter,
  getAllIncenseEncounters,
  getMapperRoutesFromPokemonId,
  getAllHoneyTreeEncounters,
  getEventEncounters,
} from '../../utils/dex/encounters';
import TrainersModal from './Trainers/TrainersModal';
import { GAMEDATA3 } from '../../../__gamedata';
import { Location } from './Location';
import mapperImage from "../../../static/img/new_small_mapper.png";

const canvasDimensions = {
  width: 1280,
  height: 720
}

const versionNumber = "Beta 1.2.1";

export const Mapper = ({ pokemonList3, pokemonList, pokemonListV }) => {
  const isBrowser = useIsBrowser();
  if (!isBrowser) {
    return null;
  }
  const [mouseCoords, setMouseCoords] = useState({ x: 0, y: 0 });
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedZone, setSelectedZone] = useState("");

  const [encounterLocations, setEncounterLocations] = useState([]);
  const [encOptions, setEncOptions] = useState({
    swarm: false,
    radar: false,
    timeOfDay: "1",
    incense: false,
    rod: "1",
  });

  const [selectedPokemon, setSelectedPokemon] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemLocations, setItemLocations] = useState([]);
  const [pokemonName, setPokemonName] = useState('');

  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [trainerList, setTrainerList] = useState([]);
  const [showTrainerModal, setShowTrainerModal] = useState(false);

  const [searchBarTrainer, setSearchBarTrainer] = useState(null);
  const skipSearchClear = useRef(false);

  const [showSettings, setShowSettings] = useState(false);
  const [colors, setColors] = useState({
    hov: { r: 247, g: 100, b: 200, a: 0.7 },
    sel: { r: 72, g: 113, b: 247, a: 0.8 },
    enc: { r: 247, g: 0, b: 0, a: 0.7 },
    default: "transparent"
  });

  const [encounterList, setEncounterList] = useState({
    GroundEnc: [],
    SurfEnc: [],
    RodEnc: [],
    honey: [],
    event: [],
  });
  const [itemsList, setItemsList] = useState({ field: [], hidden: [], scripted: [] })
  const [shopItemsList, setShopItems] = useState({mart: [], fixed: [], heartScale: []});


  const [selectedTab, setSelectedTab] = useState(
    new URLSearchParams(window.location.search).has('trainerId') ? 1 : 0
  );

  const handleTabChange = (newTab) => {
    setSelectedTab(newTab);
  };

  //Handle URL query parameters for trainer ID
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trainerId = params.get('trainerId');

    if (trainerId) {
      const zoneId = getZoneIdFromTrainerId(trainerId, GAMEDATA3);
      if (zoneId) {
        const location = getLocationCoordsFromZoneId(zoneId);
        if (location) {
          setSelectedZone(location.name);
        }
        handleSetLocationZoneId(zoneId);

        const trainers = getTrainersFromZoneId(zoneId, GAMEDATA3);
        const trainer = trainers.find(t => t.trainerId === parseInt(trainerId));
        if (trainer) {
          setSelectedTrainer(trainer);
          setShowTrainerModal(true);
        }
      }
    }
  }, []);
  const locationId = useRef(null);
  useEffect(() => {
    if(locationId !== null) {
      setEncounterList(setAllEncounters(locationId.current))
    }
  }, [encOptions]);

  useEffect(() => {
    setEncounterLocations(getMapperRoutesFromPokemonId(selectedPokemon?.id, GAMEDATA3));
  }, [selectedPokemon]);

  // Clear SearchBar trainer selection when location or selected trainer changes
  useEffect(() => {
    if (skipSearchClear.current) {
      skipSearchClear.current = false;
      return;
    }
    setSearchBarTrainer(null);
  }, [selectedZone, selectedTrainer]);

  const openTrainerModal = () => {
    setShowTrainerModal(true);
  };
  const closeTrainerModal = () => {
    setShowTrainerModal(false);
  };

  const allTrainers = React.useMemo(() => getAllTrainers(GAMEDATA3), []);

  const handleTrainerSelect = (trainer) => {
    skipSearchClear.current = true;
    setSearchBarTrainer(trainer);
    const zoneId = trainer.zoneId;
    if (zoneId || zoneId === 0) {
      const location = getLocationCoordsFromZoneId(zoneId);
      if (location) {
        setSelectedZone(location.name);
      }
      handleSetLocationZoneId(zoneId);
      const fullTrainer = getFullTrainerById(trainer.trainerId, GAMEDATA3);
      setSelectedTrainer(fullTrainer || trainer);
      setShowTrainerModal(true);
      setSelectedTab(1);
    }
  };

  const handleOptionChange = (option, value) => {
    setEncOptions({
      ...encOptions,
      [option]: value,
    });
  };

  const handlePokemonNameChange = (pokemonName) => {
    setPokemonName(pokemonName);
  };

  const handleShowSettings = () => {
    setShowSettings(true);
  };

  const handleCloseSettings = () => {
    setShowSettings(false);
  };

  const getLocationItems = (zoneId) => {
    const fieldItems = getFieldItemsFromZoneID(zoneId, GAMEDATA3);
    const hiddenItems = getHiddenItemsFromZoneID(zoneId, GAMEDATA3);
    const scriptItems = getScriptItems(zoneId, GAMEDATA3);
    return {
      field: fieldItems,
      hidden: hiddenItems,
      scripted: scriptItems,
    }
  };

  const getAllShopItems = (zoneId, mode = GAMEDATA3) => {
    const martItems = getRegularShopItems(zoneId, mode) ?? [];
    const fixedShopItems = getFixedShops(zoneId, mode) ?? [];
    const heartScaleShopItems = getHeartScaleShopItems(zoneId, mode) ?? [];
    return {
      mart: martItems,
      fixed: fixedShopItems,
      heartScale: heartScaleShopItems
    }
  }

  const allItems = React.useMemo(() => getAllItems(GAMEDATA3), []);

  const itemLocationsById = React.useMemo(() => {
    const locationsByItemId = new Map();
    const addItem = (itemId, zoneId) => {
      if (Array.isArray(itemId)) {
        itemId.forEach((nestedItem) => addItem(nestedItem, zoneId));
        return;
      }
      if (itemId && typeof itemId === "object") {
        addItem(itemId.itemId ?? itemId.ItemNo, zoneId);
        return;
      }
      if (typeof itemId !== "number") {
        return;
      }

      const zones = locationsByItemId.get(itemId) ?? new Set();
      zones.add(zoneId);
      locationsByItemId.set(itemId, zones);
    };

    sortedCoordinates.forEach((location) => {
      const locationItems = [
        getFieldItemsFromZoneID(location.zoneId, GAMEDATA3),
        getHiddenItemsFromZoneID(location.zoneId, GAMEDATA3),
        getScriptItems(location.zoneId, GAMEDATA3),
      ];
      locationItems.forEach((items) => {
        items.forEach((item) => {
          addItem(item, location.zoneId);
        });
      });

      const martItems = getRegularShopItems(location.zoneId, GAMEDATA3) ?? [];
      const fixedShops = getFixedShops(location.zoneId, GAMEDATA3) ?? [];
      const heartScaleItems = getHeartScaleShopItems(location.zoneId, GAMEDATA3) ?? [];
      martItems.forEach((item) => addItem(item.ItemNo, location.zoneId));
      fixedShops.forEach((shop) => {
        shop.items.forEach((shopId) => {
          getFixedShopsItems(shopId, GAMEDATA3).forEach((itemId) => {
            addItem(itemId, location.zoneId);
          });
        });
      });
      heartScaleItems.forEach((item) => {
        addItem(item.ItemNo, location.zoneId);
      });
    });

    return locationsByItemId;
  }, []);

  const handleItemSelect = (item) => {
    setSelectedItem(item);
    if (!item) {
      setItemLocations([]);
      return;
    }
    const matchingLocations = new Set();
    itemLocationsById.get(item.id)?.forEach((zoneId) => matchingLocations.add(zoneId));
    setItemLocations(Array.from(matchingLocations));
  };

  const setAllEncounters = (zoneId) => {
    const areaEncounters = getAreaEncounters(zoneId, GAMEDATA3);
    if (!areaEncounters) {
      return {
        GroundEnc: [],
        SurfEnc: [],
        RodEnc: [],
        honey: [],
        event: [],
      };
    }

    const allGroundEnc = getAllGroundEncounters(areaEncounters);
    const swarmEnc = getSwarmEncounter(areaEncounters);
    const radarEnc = getRadarEncounter(areaEncounters);
    const timeOfDayEnc = getTimeOfDayEncounters(areaEncounters);
    const incenseEnc = getAllIncenseEncounters(areaEncounters);
    const allSurfEnc = getAllSurfingEncounters(areaEncounters);
    const surfIncenseEnc = getSurfingIncenseEncounter(areaEncounters);
    const honeyTreeEnc = getAllHoneyTreeEncounters(areaEncounters);
    const eventEncounters = getEventEncounters(areaEncounters);

    // This section is for the grass encounters only
    if (allGroundEnc.length > 0) {
      if (encOptions.swarm) {
        allGroundEnc[0] = swarmEnc[0]
      }
      if (encOptions.radar) {
        allGroundEnc[9] = allGroundEnc[1]
        allGroundEnc[9].encounterRate = "4%"
        allGroundEnc[1] = radarEnc[0]
      }
      if (encOptions.timeOfDay === "2") {
        allGroundEnc[2] = timeOfDayEnc[0]
        allGroundEnc[3] = timeOfDayEnc[1]
      } else if (encOptions.timeOfDay === "3") {
        allGroundEnc[2] = timeOfDayEnc[2]
        allGroundEnc[3] = timeOfDayEnc[3]
      }
      if (encOptions.incense) {
        if (incenseEnc.length > 0) {
          allGroundEnc[10] = allGroundEnc[4]
          allGroundEnc[11] = allGroundEnc[5]
          allGroundEnc[10].encounterRate = "1%"
          allGroundEnc[11].encounterRate = "1%"
          allGroundEnc[4] = incenseEnc[0]
          allGroundEnc[5] = incenseEnc[1]
        } else {
          console.error("This Route should have Incense Encounters but doesn't", zoneId)
        }
      }
    }

    // This section is for the surfing encounters only
    if(allSurfEnc.length > 0) {
      if (encOptions.incense) {
        if (surfIncenseEnc.length > 0) {
          allSurfEnc[1] = surfIncenseEnc[0]
        } else {
          console.error("This Route doesn't have Surf Incense Encounters but should:", zoneId);
        }
      }
    }

    // This section is for the Rod Encounters only
    const rodEnc = getAllRodEncounters(areaEncounters, encOptions.rod)

    return{
      GroundEnc: allGroundEnc,
      SurfEnc: allSurfEnc,
      RodEnc: rodEnc,
      honey: honeyTreeEnc,
      event: eventEncounters,
    }
  }

  const handleNewMouseMove = ({ x, y, button }) => {
    setMouseCoords({ x, y });
  };

  const handleMouseUpClick = ({ x, y }) => {
    const location = getSelectedLocation(x, y);
    if (location) {
      setSelectedLocation(location.zoneId);
      locationId.current = location.zoneId;
      setTrainerList(getTrainersFromZoneId(location.zoneId, GAMEDATA3) || []);
      setEncounterList(setAllEncounters(location.zoneId) || []);
      setSelectedZone(location.name);
      setItemsList(getLocationItems(location.zoneId));
      setShopItems(getAllShopItems(location.zoneId, GAMEDATA3))
    } else {
      setSelectedLocation(null);
      locationId.current = null;
      setTrainerList([]);
      setSelectedZone("");
      setItemsList({ field: [], hidden: [], scripted: [] });
      setShopItems({mart: [], fixed: [], heartScale: []})
    }
  };

  const handleSetLocationZoneId = (zoneId) => {
    const newZoneId = zoneId ?? null;
    setSelectedLocation(newZoneId);
    locationId.current = newZoneId;
    setTrainerList(getTrainersFromZoneId(newZoneId, GAMEDATA3));
    setEncounterList(setAllEncounters(newZoneId) || []);
    setItemsList(getLocationItems(zoneId));
    setShopItems(getAllShopItems(zoneId, GAMEDATA3))
  };

  return (
    <div className="mapper">
      <header style={{display: "flex", justifyContent: "center", marginTop: "1rem"}}>
        <h2 style={{width: "fit-content"}}>Luminescent Platinum Mapper ({versionNumber})</h2>
      </header>
      <div
        className="canvasCol"
        style={{gridTemplate: `${canvasDimensions.height}px / ${canvasDimensions.width}px auto`}}
      >
        <Canvas
          width={canvasDimensions.width}
          height={canvasDimensions.height}
          onMouseMove={handleNewMouseMove}
          onMouseUp={handleMouseUpClick}
          captureAllKeyEvents={false}
        >
          <Image
            x={0}
            y={0}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            src={mapperImage}
          />
          {sortedCoordinates.map((location, locationIndex) => (
            <>
              <Location
                key={`${location.zoneId}-${locationIndex}`}
                location={location}
                mouseCoords={mouseCoords}
                selectedLocation={selectedLocation}
                encounterLocations={encounterLocations}
                itemLocations={itemLocations}
                colors={colors}
              />
              <Rect
                key={`outline-${location.zoneId}-${locationIndex}`}
                x={location.x}
                y={location.y}
                x2={location.x + location.width}
                y2={location.y + location.height}
                color={"#000"}
                fill={false}
              />
            </>
          ))}
        </Canvas>
        <MapperTabPanel
          encOptions={encOptions}
          handleOptionChange={handleOptionChange}
          encounterList={encounterList}
          pokemonName={pokemonName}
          pokemonList={pokemonList3}
          trainerList={trainerList}
          selectedTrainer={selectedTrainer}
          setSelectedTrainer={setSelectedTrainer}
          openTrainerModal={openTrainerModal}
          itemsList={itemsList}
          shopItemsList={shopItemsList}
          routeId={selectedLocation}
          selectedTab={selectedTab}
          onTabChange={handleTabChange}
          selectedItem={selectedItem}
        />
      </div>
      <SearchBar
        canvasDimensions={canvasDimensions}
        pokemonList={pokemonList3}
        debouncedText={pokemonName}
        handleDebouncedTextChange={handlePokemonNameChange}
        locationName={selectedZone}
        setLocationName={setSelectedZone}
        setLocationZoneId={handleSetLocationZoneId}
        selectedPokemon={selectedPokemon}
        setSelectedPokemon={setSelectedPokemon}
        handleShowSettings={handleShowSettings}
        allTrainers={allTrainers}
        onTrainerSelect={handleTrainerSelect}
        searchBarTrainer={searchBarTrainer}
        setSearchBarTrainer={setSearchBarTrainer}
        allItems={allItems}
        selectedItem={selectedItem}
        setSelectedItem={handleItemSelect}
      />
      <TrainersModal
        showModal={showTrainerModal}
        onHide={closeTrainerModal}
        pokemonList={pokemonList3}
        selectedTrainer={selectedTrainer}
      />
      <SettingsModal
        colors={colors}
        setColors={setColors}
        showModal={showSettings}
        onHide={handleCloseSettings}
      />
    </div>
  );
}
