sap.ui.define([], function () {
    "use strict";

    return {

        updateStepStatusByStepName: function (oComponent, stepName, newStatus) {

            const oDataModel = oComponent.getModel("local");
            const records = oDataModel.getProperty("/records");

            const ricefId = oComponent.getModel("global").getProperty("/currentRicefId");

            const recordIndex = records.findIndex(r => r.ricefId === ricefId);
            if (recordIndex === -1) {
                console.error("RICEF not found:", ricefId);
                return;
            }

            const record = records[recordIndex];

            // ⭐ SPECIAL CASE: If Code Review → ALSO mark Generate Code as Success
            if (stepName === "Code Review") {
                const genCodeIndex = record.steps.findIndex(s => s.subtitle === "Generate Code");

                if (genCodeIndex !== -1) {
                    record.steps[genCodeIndex].status = "Success";
                }
            }

            // ⭐ Find the requested step
            const stepIndex = record.steps.findIndex(s => s.subtitle === stepName);

            if (stepIndex === -1) {
                console.error("Step not found:", stepName);
                return;
            }

            // ⭐ Update the step status
            record.steps[stepIndex].status = newStatus;

            // // ⭐ FORCE UI UPDATE — THIS IS THE FIX
            // oDataModel.setProperty("/records", JSON.parse(JSON.stringify(records)));

            // OPTIONAL: For debugging
            console.log("Updated records:", records);
            oDataModel.refresh(true);
            // oComponent.byId("railSvg").setContent(oComponent._renderRailSvg());
        }
    };
});