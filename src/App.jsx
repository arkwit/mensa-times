import { useState, useEffect } from 'react'

import './App.css'

const api_adress = "https://api.studentenwerk-dresden.de/openmensa/v2"

function CanteenButton({canteen, onClick}){
    const baseUrl = "https://static.studentenwerk-dresden.de/mensen/logos";

    const localFallback = "src/assets/mensa-fallback.png"


    const name = canteen.menu.split("/").at(-1).split(".")[0];

    return (
        <button className="canteenButton" onClick={onClick}>
            <img
                src={`${baseUrl}/${name}.png`}
                className="canteenImage"
                data-attempt="0"
                onError={(e) => {
                    const img = e.currentTarget;
                    const attempt = Number(img.dataset.attempt);

                    if (attempt === 0) {
                        const fallbackName = name.startsWith("mensa-")
                            ? name.replace("mensa-", "")
                            : "mensa-" + name;
                        img.src = `${baseUrl}/${fallbackName}.png`;
                        img.dataset.attempt = "1";
                    } else {
                        img.src = localFallback;
                    }
                }}
            />
            {canteen.name}
        </button>
    )
}


function CanteenList(
    {canteenSelect}
){
    const [data, setData] = useState([]);
    useEffect(() => {
       getData()
    }, [])

    const getData = async () => {
        const response = await fetch(api_adress + "/canteens");

        setData(await response.json());
    };


    return (
        <div className="canteenList">
            {data.map((canteen) => {
                
                return(
                    <CanteenButton
                        canteen={canteen}
                        onClick={() => canteenSelect(canteen.id)}
                    />
                )
            })}
        </div>
    )
}


function MealList({canteenID, date}) {

    const [data, setData] = useState([]);
    useEffect(() => {
       getData()
    }, [])

    const getData = async () => {
        const response = await fetch(api_adress + "/canteens/" + canteenID + "/days/" + date + "/meals");

        setData(await response.json());
    }
    
    return (
        <div>
            Canteen in child: {canteenID}
            <div className="mealList">
                {data.map((meal) => {
                    return(
                        <div> {meal.name} </div>
                    )
                })}
            </div>
        </div>
    )
}

function App() {
    const [selectedCanteen, setSelectedCanteen] = useState("6");


    return(
        <div>
            <CanteenList
                canteenSelect={(key) => setSelectedCanteen(key)}
            />
            Canteen in parent: {selectedCanteen}
            <MealList
                canteenID={selectedCanteen}
                date="2026-02-03"
            />
        </div>
    )
}


export default App
