const INVENTORY_WIDTH = 200;
const INVENTORY_PADDING = 20;
const MAX_ICON_SIZE = 70;

const SCTEngine =  class {

    constructor (container, width, height) {
        console.log(`${container} ${height}x${width}`);
        this.width = width
        this.height = height
        this.modelWorker = new Worker("js/worker.js");
                this.modelWorker.onmessage = function ({data: {solution, error}}) {
            if (solution) console.log(JSON.stringify(solution, null, "  "));
            else this.modelWorker.onerror(error);
        };

        this.modelWorker.onerror = function (err) {
            console.log(`Error: ${err.message || err}`);
        };
        this.transportCost = 1;
        this.imgScale = 1;
        this.#setupStage(container);
    };

    #setupStage(container){
        this.stage = new Konva.Stage({
            container: container,
            width: width,
            height: height,
        });

        this.draggablesLayer = new Konva.Layer();
        this.backgroundImageLayer = new Konva.Layer();
        this.gridLayer = new Konva.Layer();
        this.inventoryLayer = new Konva.Layer();
        this.networkLayer = new Konva.Layer();


        this.stage.add(this.backgroundImageLayer);
        this.stage.add(this.gridLayer);
        this.stage.add(this.inventoryLayer);
        this.stage.add(this.networkLayer);
        this.stage.add(this.draggablesLayer);

        // inventory background
        var rect = new Konva.Rect({
            x: this.width - INVENTORY_WIDTH,
            width: INVENTORY_WIDTH,
            height: height,
            fill: 'grey',
            stroke: 'black',
            strokeWidth: 1
        });
        this.backgroundImageLayer.add(rect);
    };

    toggleGrid = function () {
        let sct = this;
        return function () {
            var shapes = sct.gridLayer.getChildren();

            // flip show property
            for (var n = 0; n < shapes.length; n++) {
                var shape = shapes[n];
                var f = shape.fill();
                shape.fill(f == 'red' ? null : 'red');
            }
        }
    }

           #locationDragEnd = function (img) {
            const sct = this;
            return function () {
                sct.#snapToGrid(img);
                sct.#computeRouting();
            };
        }

    #snapToGrid(draggable) {
        var img_center = [draggable.x() + draggable.width() / 2, draggable.y() + draggable.height() / 2];
        if (img_center[0] > this.width - INVENTORY_WIDTH) {
            draggable.absolutePosition({
                y: draggable.inventoryPosition[1]
            });
            draggable.inInventory = true;
        } else {
            var new_pos = [draggable.x() + draggable.width() / 2, draggable.y() + draggable.height() / 2];
            var img_max_diff = 500000;
            var gridPoints = this.gridLayer.getChildren();

            // find closest grid point
            for (var n = 0; n < gridPoints.length; n++) {
                var shape = gridPoints[n];
                var shape_x = shape.x();
                var shape_y = shape.y();
                let dist = Math.pow(shape_x - img_center[0], 2) + Math.pow(shape_y - img_center[1], 2);
                if (dist < img_max_diff) {
                    new_pos = [shape_x, shape_y];
                    img_max_diff = dist;
                }
            }
            draggable.absolutePosition({
                x: new_pos[0] - draggable.width() / 2,
                y: new_pos[1] - draggable.height() / 2
            });
            draggable.inInventory = false;
        }
    };

    async loadConfig(json) {
        this.#loadBackgroundImg(json);
        this.transportCost = json["transport_cost"] / this.imgScale; // adapt to scale
        this.#drawGridPoints(json);
        var group_label_y = 50;
        var baseLocationId = 0;
        for (var location_group in json["base_locations"]) {
            var group_name = new Konva.Text({
                x: window.innerWidth - INVENTORY_WIDTH + INVENTORY_PADDING,
                y: group_label_y,
                fontFamily: 'Calibri',
                fontSize: 24,
                align: 'center',
                text: json["base_locations"][location_group]["title"],
                fill: 'white'
            });
            this.inventoryLayer.add(group_name);
            let x_pos_base = this.width - INVENTORY_WIDTH + INVENTORY_PADDING;
            let offset = 10;
            for (let groupCount = 0; groupCount < json["base_locations"][location_group]["number"]; groupCount++) {
                let capacity = json["base_locations"][location_group]["capacity"];
                let size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE;
                let max_per_row = Math.floor((INVENTORY_WIDTH - 2 * INVENTORY_PADDING) / (size + offset));
                let x_pos = x_pos_base + (groupCount % max_per_row) * (size + offset);
                let y_pos = group_label_y + 30 + Math.floor(groupCount / max_per_row) * (size + offset);
                let name = `L${baseLocationId}`;
                Konva.Image.fromURL(
                    json["warehouse_icon_path"],
                    (img) => {
                        img.setAttrs({
                            width: size,
                            height: size,
                            x: x_pos,
                            y: y_pos,
                            name: name,
                            draggable: true
                        });
                        img.inventoryPosition = [x_pos, y_pos];
                        img.inInventory = true;
                        img.capacity = capacity;
                        this.draggablesLayer.add(img);

                        img.on('dragend', this.#locationDragEnd(img));
                    })
                baseLocationId += 1;
            }
            group_label_y += 180;
        }

        for (let factoryId = 0; factoryId < json["factories"].length; factoryId++) {
            let factoryDict = json["factories"][factoryId];
            let size = Math.sqrt(factoryDict["capacity"] / 100) * MAX_ICON_SIZE;
            let x_pos = factoryDict["x"] * this.imgScale - size / 2
            let y_pos = factoryDict["y"] * this.imgScale - size / 2
            Konva.Image.fromURL(
                json["factory_icon_path"],
                (img) => {
                    img.setAttrs({
                        width: size,
                        height: size,
                        x: x_pos,
                        y: y_pos,
                        name: factoryDict["name"],
                        draggable: false
                    });
                    img.customType = "factory";
                    img.capacity = factoryDict["capacity"];
                    this.networkLayer.add(img);

                })
        }

        for (let supplierId = 0; supplierId < json["supplier"].length; supplierId++) {
            let supplierDict = json["supplier"][supplierId];
            let size = Math.sqrt(supplierDict["capacity"] / 100) * MAX_ICON_SIZE;
            let x_pos = supplierDict["x"] * this.imgScale - size / 2
            let y_pos = supplierDict["y"] * this.imgScale - size / 2
            Konva.Image.fromURL(
                json["supplier_icon_path"],
                (img) => {
                    img.setAttrs({
                        width: size,
                        height: size,
                        x: x_pos,
                        y: y_pos,
                        name: supplierDict["name"],
                        draggable: false
                    });
                    img.customType = "supplier";
                    img.capacity = supplierDict["capacity"];
                    this.networkLayer.add(img);

                })
            }
        }

    #drawGridPoints(json) {
        var grid_points = json["grid_points"];
        // draw shape overlays
        for (let n = 0; n < grid_points.length; n++) {
            var point = grid_points[n];

            var gridOverlay = new Konva.Circle({
                x: point[0] * this.imgScale,
                y: point[1] * this.imgScale,
                radius: 5,
            });
            this.gridLayer.add(gridOverlay);
        }
    }

    #loadBackgroundImg(json) {
        var imageObj = new Image();
        imageObj.src = json["map_path"];
        // draw backgroundImage
        var backgroundImage = new Konva.Image({
            image: imageObj,
        });
        this.backgroundImageLayer.add(backgroundImage);
        var imgRatio = json["map_size"]["width"] / json["map_size"]["height"];
        this.imgScale = this.height / json["map_size"]["height"];
        imageObj.height = this.height;
        imageObj.width = this.height * imgRatio;
    }

    getModelStr() {
        let factories = new Set();
        let suppliers = new Set();
        let locations = new Set();

        var networkElements = this.networkLayer.getChildren();
        var locationElements = this.draggablesLayer.getChildren();
        for (let n = 0; n < locationElements.length; n++) {
            var locationElement = locationElements[n];
            if (!locationElement.inInventory) {
                locations.add(locationElement)
            }
        }
        for (let n = 0; n < networkElements.length; n++) {
            var networkElement = networkElements[n];
            if (networkElement.customType === "factory") {
                factories.add(networkElement)
            } else {
                suppliers.add(networkElement)
            }
        }
        var varCounter = 1;
        var constrCounter = 1;
        var in_flow = {};
        var out_flow = {};

        var objective = " obj: "
        var constraints = ""
        const transportCost = this.transportCost;
        locations.forEach(function (l) {
            var flowConstr = ` c${constrCounter}: `
            factories.forEach(function (f) {
                // let varName = `outFlow${l.name()}${f.name()}`;
                let varName = `x${varCounter}`;
                out_flow[[l.name(), f.name()]] = varName;
                varCounter += 1;
                let cost = Math.sqrt(Math.pow(f.x() - l.x(), 2) + Math.pow(f.y() - l.y(), 2)) * transportCost;
                objective += ` + ${cost} ${varName}`
                flowConstr += ` + ${varName}`
            });
            suppliers.forEach(function (s) {
                // let varName = `inFlow${s.name()}${l.name()}`;
                let varName = `x${varCounter}`;
                in_flow[[s.name(), l.name()]] = varName;
                varCounter += 1;
                let cost = Math.sqrt(Math.pow(s.x() - l.x(), 2) + Math.pow(s.y() - l.y(), 2)) * transportCost;
                objective += ` + ${cost} ${varName}`
                flowConstr += ` - ${varName}`
            })
            flowConstr += " = 0";
            constraints += flowConstr + "\n";
            constrCounter += 1;
        })

        locations.forEach(function (l) {
            var locCapConstr = ` c${constrCounter}:`;
            suppliers.forEach(function (s) {
                let varName = in_flow[[s.name(), l.name()]];
                console.log(`in_flow[${s.name()}, ${l.name()}] -> ${varName}`)
                locCapConstr += ` + ${varName}`
            })
            locCapConstr += ` <= ${l.capacity}`
            constraints += locCapConstr + "\n";
            constrCounter += 1;
        })

        suppliers.forEach(function (s) {
            var suppCapConstr = ` c${constrCounter}:`;
            locations.forEach(function (l) {
                let varName = in_flow[[s.name(), l.name()]];
                suppCapConstr += ` + ${varName}`
            })
            suppCapConstr += ` <= ${s.capacity}`
            constraints += suppCapConstr + "\n";
            constrCounter += 1;
        })

        factories.forEach(function (f) {
            var facCapConstr = ` c${constrCounter}:`;
            locations.forEach(function (l) {
                let varName = out_flow[[l.name(), f.name()]]
                facCapConstr += ` + ${varName}`
            })
            facCapConstr += ` = ${f.capacity}`
            constraints += facCapConstr + "\n";
            constrCounter += 1;
        })

        let modelStr = "Minimize\n"
        return modelStr + objective + "\nSubject To\n" + constraints + "End"
    }

    #computeRouting() {
            var locationElements = this.draggablesLayer.getChildren();
            var totalCapacity = 0;
            for (var n = 0; n < locationElements.length; n++) {
                var locationElement = locationElements[n];
                if (!locationElement.inInventory) {
                    totalCapacity += locationElement.capacity;
                }
            }

            if (totalCapacity >= 100) {
                let txt = this.getModelStr();
                console.log(txt);
                this.modelWorker.postMessage(txt);
            }
        }
}
