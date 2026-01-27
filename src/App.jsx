import { useState, useEffect } from 'react'
import './App.css'

function CanteenList(){
    const [data, setData] = useState([]);
    useEffect(() => {
       getData()
    }, [])

    const getData = async () => {
        const response = await fetch("https://api.studentenwerk-dresden.de/openmensa/v2/canteens");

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
                        <div>
                        <img 
                            src={location}
                            height="50"
                        />
                        <li className="list-group-item" key={canteen.id}> {canteen.name} </li>
                        </div>
                    )
                })}
            </o1>
        </div>
    )
}

function OldApp() {
    const [data, setData] = useState([]);

    useEffect(() => {
       getData()
    }, [])



    const getData = async () => {
        const response = await fetch("https://api.studentenwerk-dresden.de/openmensa/v2/canteens");

        setData(await response.json());
    }

    return (
        <div>
            <o1 className="list-group list-group-numbered">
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
                        <div>
                        <li> {name} {location} </li>
                        <img 
                            src={location}
                            height="50"
                        />
                        <li className="list-group-item" key={canteen.id}> {canteen.name} {canteen.city}</li>
                        </div>
                    )
                })}
            </o1>
        </div>
    )
}

function App() {

    return(
        <CanteenList />
    )

}


export default App
