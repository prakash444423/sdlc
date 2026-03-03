sap.ui.define([], function () {
    "use strict";

    return {

        criticalityState: function (value) {
            if (!value) return "None";

            switch (value) {
                case "Critical":
                    return "Error";
                case "Warning":
                    return "Warning";
                case "Success":
                    return "Success";
                default:
                    return "Information";
            }
        },

        criticalityIcon: function (value) {
            if (!value) return "sap-icon://information";

            switch (value) {
                case "Critical":
                    return "sap-icon://error";
                case "Warning":
                    return "sap-icon://alert";
                case "Success":
                    return "sap-icon://accept";
                default:
                    return "sap-icon://information";
            }
        }

    };
});