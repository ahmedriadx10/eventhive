import app from "./app"
import config from "./config"

const startServer=async()=>{

try {




app.listen(config.port,()=>{


  console.log(`Server is running on port ${config.port}`)
}) 
} catch (error) {
  
console.log("Error from initilize server",error)

}

}


startServer()