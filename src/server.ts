import express from "express"
import app from "./app"
import config from "./config"
import { init_database } from "./config/initDB"
const port = 3000

// console.log(config)



const start_server = async () => {
    try {
        init_database();
        console.log("database connected");
        app.listen(config.port, () => {
            console.log(`server running on port ${config.port}`)
        })

    } catch (error) {
        console.log("failed to connect server", error)

    }
}


start_server();