# CarLog

CarLog is a shared desktop workspace for a small repair shop on one PC.
The app uses Electron, HTML, CSS, JavaScript and a local SQLite database.

Run `npm ci` after cloning, then `npm start`. Choose Start to open Vehicles.

Open a vehicle card to see its details and service history. Search visits by
text or filter by year. The workspace reads from local SQLite.
Use Add vehicle to create a record or the pencil to update an existing vehicle.
Make, model, year, registration plate, meter reading and body type are required.
VIN, owner, phone and generation are recommended. Other fields are optional.
Both forms save to the local database. A changed meter reading or unit applies
to the current vehicle only. Each past visit keeps its own reading.
For a rollback or meter replacement, leave the actual reading empty if unknown.
Select Estimated when the actual reading is approximate.

Open a vehicle and choose Add service record. Enter the service date, meter
reading and a summary. Notes, parts and labour are optional. The latest visit
sets Last inspection and the current reading. For same-day visits, the most
recent entry wins. An earlier visit only adds to the history.
Use Other in the Fuel menu to enter a custom fuel type.

The vehicle list starts empty on a new installation. By default the latest
service date comes first. Vehicles without a service record appear last.
