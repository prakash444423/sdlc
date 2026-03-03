sap.ui.define([
    "sap/ui/core/mvc/Controller",
    'sap/m/MessageToast',
    	"sap/m/MessageBox"
], (Controller, MessageToast, MessageBox) => {
    "use strict";

    return Controller.extend("sdlc.controller.ChatView", {
        onInit() {

            // let Illustration = new sap.m.IllustratedMessage({
            //     illustrationType: sap.m.IllustratedMessageType.NoSearchResults
            // })
            // this.byId("dashV0").addItem(Illustration)
        },
        onProceed: function () {

            let SelType = this.byId("saccType");

            if (SelType.getSelectedKey() === "Developer") {
                this.getOwnerComponent().getRouter().navTo("Dashboard");
                return;
            }
MessageBox.information(SelType.getSelectedKey() + " is Under Construction")

            // this.byId("avatarType").setSrc(SelType.getSelectedItem().getIcon()).setVisible(true);
            // this.byId("hdrAccType").setText(SelType.getSelectedKey()).setVisible(true);
            // this.byId("hdrSepe").setVisible(true);
        }
    });
});