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
                // images are not fetched but rather loaded directly from server
                src={`${baseUrl}/${name}.png`}
                className="canteenImage"
                // if template name doesn't exist allow up to one modification, then fallback
                data-attempt="0"
                onError={(e) => {
                    const img = e.currentTarget;
                    const attempt = Number(img.dataset.attempt);

                    if (attempt === 0) {
                        // check wether to add/remove "mensa-"
                        const fallbackName = name.startsWith("mensa-")
                            ? name.replace("mensa-", "")
                            : "mensa-" + name;
                        img.src = `${baseUrl}/${fallbackName}.png`;
                        img.dataset.attempt = "1";
                    } else {
                        // revert to local fallback if neither work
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
                        key={canteen.id}
                        canteen={canteen}
                        onClick={() => canteenSelect(canteen.id)}
                    />
                )
            })}
        </div>
    )
}

function DateButton({date, onClick}){

    return (
        <button className="dateButton" onClick={onClick}>
            {date.date}
        </button>
    )
}

function DateList({canteenID, dateSelect}) {
    const [dates, setDates] = useState([]);

    useEffect(() => {
        const getDates = async () => {
            const adress = api_adress + "/canteens/" + canteenID + "/days";
            const response = await fetch(adress);

            setDates(await response.json());
        }

        if (canteenID) {
            getDates()
        }
    }, [canteenID])

    return (
        <div className="dateList">
            {dates.map((date) => {
                return(
                    <DateButton
                        key={date.date}
                        date={date}
                        onClick={() => dateSelect(date.date)}
                    />
                )
            })}
        </div>
    )
}


function MealList({canteenID, date}) {

    const [data, setData] = useState([]);

    useEffect(() => {
        setData([]);
        
        // TODO fix it
        const checkOpen = async () => {
            const adress = api_adress + "/canteens/" + canteenID + "/days/" + date;
            const response = await fetch(adress);
            const content = await response.json();

            return !content.closed;
        }


        const getData = async () => {
            const adress = api_adress + "/canteens/" + canteenID + "/days/" + date + "/meals";
            const response = await fetch(adress);

            const content = await response.json();

            console.log(content);

            if (content.length > 0){
                setData(content);
            } else {
                setData([{"id": 0, "name":"Date is outside of meal plan"}]);
            }
        };


        const open = checkOpen();

        if (canteenID && open) {
            console.log(open);
            getData();
        } else {
            const rejection = "Selected Canteen doesn't offer meals at " + date;
            setData([{"id": 0, "name":rejection}]);
        }

    }, [canteenID, date])

   
    return (
        <div>
            <div className="mealList">
                {data.map((meal) => {
                    return(
                        <div key={meal.id}> {meal.name} </div>
                    )
                })}
            </div>
        </div>
    )
}

function App() {
    let today = new Date().toISOString().slice(0, 10)

    const [selectedCanteen, setSelectedCanteen] = useState("28");
    const [selectedDate, setSelectedDate] = useState(today);

    return(
        <div>
            <CanteenList
                canteenSelect={(key) => setSelectedCanteen(key)}
            />
            <MealList
                canteenID={selectedCanteen}
                date={selectedDate}
            />
            <DateList
                canteenID={selectedCanteen}
                dateSelect={(key) => setSelectedDate(key)}
            />
        </div>
    )
}


export default App
