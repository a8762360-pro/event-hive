import dotenv from "dotenv"
import path from "node:path"


 dotenv.config({path: path.join(process.cwd(),".env")})

const config = {
    port: process.env.PORT,
    db_url: process.env.DB_CONNECTION_URL,
    jwt_secret: process.env.JWT_SECRET
}


// console.log(config)

export default config;