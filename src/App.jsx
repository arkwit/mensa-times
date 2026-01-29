import { useState, useEffect } from 'react'
import './App.css'

const api_adress = "https://api.studentenwerk-dresden.de/openmensa/v2"

function CanteenButton({id, name, image}){

    return (
        <button className="canteenButton">
            <img src={image} width="40" />
            {name}
        </button>
    )
}


function CanteenList(){
    const [data, setData] = useState([]);
    useEffect(() => {
       getData()
    }, [])

    const getData = async () => {
        const response = await fetch(api_adress + "/canteens");

        setData(await response.json());
    }

    return (
        <div>
            <o1 className="canteenList">
                {data.map((canteen) => {
                    var name = canteen.menu.split("/").at(-1).split(".")[0];

                    var location = `https://static.studentenwerk-dresden.de/mensen/logos/${name}.png`

                    fetch(location, {method:"HEAD"}).then(
                        async (res) => {
                            if (res.ok) {
                                await res;
                                console.log(`${name} logo found`)
                            } else {
                                console.log(`${name} logo not found`)
                            }
                    }).catch(
                        err => {
                            console.log("Error:", err)
                            console.log(`${name} logo not found and error raised`)
                            if (name.startsWith("mensa-")){
                                name = name.split("mensa-")[1];
                                location = `https://static.studentenwerk-dresden.de/mensen/logos/${name}.png`;
                            } else {
                                name = "mensa-"+name;
                            }
                    })
                    
                    return(
                        <CanteenButton id={canteen.id} name={canteen.name} image={location} />
                    )
                })}
            </o1>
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
            <o1 className="mealList">
                {data.map((meal) => {
                   
                    return(
                        <div> {meal.name} </div>
                    )
                })}
            </o1>
        </div>
    )
}

function App() {

    return(
        <div>
            <CanteenList />
            <MealList canteenID="6" date="2026-01-29"/>
        </div>
    )
}


export default App
