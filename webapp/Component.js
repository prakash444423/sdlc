sap.ui.define([
    "sap/ui/core/UIComponent",
    "zsdlctool/model/models",
    "sap/ui/model/json/JSONModel"
], (UIComponent, models, JSONModel) => {
    "use strict";

    return UIComponent.extend("zsdlctool.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);


            var oLocal = new JSONModel();
            oLocal.loadData("util/data.json", null, false);
            this.setModel(oLocal, "local");
            // NOW: getModel("local") ALWAYS WORKS

            // 3️⃣ Global model to store selected RICEF ID
            var oGlobal = new JSONModel({
                currentRicefId: null,
            });
            this.setModel(oGlobal, "global");

            // 4️⃣ Initialize routing
            this.getRouter().initialize();
            this.setModel(oGlobal, "global");

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // enable routing
            this.getRouter().initialize();
        }
    });
});