sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/routing/History",
    "sap/m/IllustratedMessage",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
], (Controller, JSONModel, History, IllustratedMessage, Fragment, Filter) => {
    "use strict";

    return Controller.extend("zsdlctool.controller.Dashboard", {
        onInit: async function () {

            //  Detect system theme (Windows / Mac / OS-level dark mode)
            // const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

            // // Apply theme initially
            // if (systemDark.matches) {
            //   sap.ui.getCore().applyTheme("sap_fiori_3_dark");
            // } else {
            //   sap.ui.getCore().applyTheme("sap_fiori_3");
            // }
            let oMessage = new IllustratedMessage({
                illustrationType: sap.m.IllustratedMessageType.BeforeSearch,
                // title: "Use Search Filters",
                description: ""
            });

            this.byId("msgBox").addItem(oMessage);
            // Allow SVG click handlers
            window._statusStepClick = this.onStepClicked.bind(this);
        },
        navHome: function(){
this.getOwnerComponent().getRouter().navTo("RouteChatView");
        },
        onAvatarPressed: function (e) {
            if (!this._oPop) {
                Fragment.load({
                    name: "zsdlctool.Fragments.User",
                    controller: this
                }).then(function (oPop) {
                    this._oPop = oPop;

                    this.getView().addDependent(this._oPop);

                    this._oPop.openBy(e.getSource());
                }.bind(this));
            } else {
                this._oPop.openBy(e.getSource());
            }
            return;
        },
        busy: function () {
            sap.ui.core.BusyIndicator.show(0);
        },
        hide: function () {
            sap.ui.core.BusyIndicator.hide(0);
        },
        onSearch: function () {
            this.busy();
            let view = this.getView();

            let Platform = view.byId("inpPlatform").getSelectedKey();
            let Process = view.byId("inpProcessArea").getSelectedKey();

            if (!Platform || !Process) {

                if (!this._oDialog) {
                    Fragment.load({
                        name: "zsdlctool.Fragments.Dialog",
                        controller: this
                    }).then(function (oDialog) {
                        this._oDialog = oDialog;

                        this.getView().addDependent(this._oDialog);

                        this._oDialog.open();
                    }.bind(this));
                } else {
                    this._oDialog.open();
                }
                this.hide();
                return;
            }

            this.byId("token").removeAllTokens();

            this.byId("token").addToken(new sap.m.Token({ text: Platform, key: Platform, selected: true }));
            this.byId("token").addToken(new sap.m.Token({ text: Process, key: Process, selected: true }));

            const prefix = Platform.split(" ")[1] + Process.split(" ")[1];

            const oModel = this.getView().getModel("local");

            // keep original data in a backup if needed
            if (!this._allRecords) {
                this._allRecords = oModel.getProperty("/records").slice();
            }

            const filtered = this._allRecords.filter(item =>
                item.ricefId.startsWith(prefix)
            );

            // Replace records array (table auto updates)
            oModel.setProperty("/records", filtered);

            // this.byId("fil").setText(Platform);
            // this.byId("fil0").setText(Process);
            let that = this;
            setTimeout(function () {
                that.byId("msgBox").setVisible(false);
                that.byId("dashTable").setVisible(true);
                that.hide();
            }, 1000)


        },
        onTokenDelete: function (oEvent) {
            let view = this.getView();
            let Platform = view.byId("inpPlatform").getSelectedKey();
            let Process = view.byId("inpProcessArea").getSelectedKey();
            var aDeletedTokens = oEvent.getParameter("tokens");
            var oTokenizer = oEvent.getSource();

            aDeletedTokens.forEach(function (oToken) {
                // MessageToast.show("Token deleted: " + oToken.getText());
                if (oToken.getKey() === Platform) {
                    view.byId("inpPlatform").setSelectedKey();
                }
                if (oToken.getKey() === Process) {
                    view.byId("inpProcessArea").setSelectedKey();
                }
                oTokenizer.removeToken(oToken);
            });
            if (oTokenizer.getTokens().length === 0) {
                this.onReset();
            }
        },
        onDialogClose: function () {
            this._oDialog.close();
        },
        onReset: function () {
            let that = this;
            this.busy();
            setTimeout(function () {
                that.byId("inpPlatform").setSelectedKey();
                that.byId("inpProcessArea").setSelectedKey();
                that.byId("msgBox").setVisible(true);
                that.byId("dashTable").setVisible(false);
                that.byId("token").removeAllTokens();
                const oModel = that.getView().getModel("local");
                oModel.setProperty("/records", that._allRecords);
                that.hide();
            }, 1000)

        },
        onNavigateToFDS: function () {
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.navTo("FDS");
        },
        onNavigateToStatus: function (event) {
            const payload = event.getSource().getBindingContext("local").getObject();
            this.busy();
            // Panel.setExpandable(true);
            // Panel.setExpanded(false);

            // this.byId("statusPanel").setVisible(true);
            // this.byId("ricefTitle").setText("Ricef ID: " + payload.ricefId);
            // this.getView().setModel(new sap.ui.model.json.JSONModel(record), "detail");
            // this.aSteps = payload.steps;
            // this._renderRailSvg();

            // 1️⃣ Save in global model (usual flow)
            this.getOwnerComponent()
                .getModel("global")
                .setProperty("/currentRicefId", payload.ricefId);

            // 2️⃣ Persist for reloads
            localStorage.setItem("selectedRicefId", payload.ricefId);


            this.getOwnerComponent().getRouter().navTo("Status");
        },
        formatCircleSvg: function (status) {
            let color, label;

            switch (status) {
                case "Success":
                    color = "green";   // green
                    label = "C";         // Completed
                    break;
                case "Warning":
                    color = "orange";   // yellow
                    label = "P";         // In Progress
                    break;
                case "Error":
                    color = "#bb0000";   // red
                    label = "E";         // Error
                    break;
                case "Information":
                default:
                    color = "grey";   // blue
                    label = "N";         // Yet To Begin
                    break;
            }

            return `
        <svg width="26" height="26" viewBox="0 0 26 26">
            <circle cx="13" cy="13" r="11" fill="${color}" stroke="#ffffff" stroke-width="2"/>
            <text x="13" y="17" font-size="12" fill="#ffffff" text-anchor="middle"></text>
        </svg>
    `;
        },

        onStepClicked: function (index) {

            const step = this.aSteps[index];

            if (!step) return;

            // Special case: Code Generation → open Build Code
            if (step.subtitle === "Generate Code") {
                window.open("https://ba77d70dtrial.us10.build.cloud.sap/lobby", "_blank");
                return;
            }

            // Otherwise navigate to corresponding step screen
            this.getOwnerComponent().getRouter().navTo("FDS", {
                key: step.subtitle
            });

            sap.m.MessageToast.show("Navigating to: " + step.subtitle);
        },

        //--------------------------------------------------------------------
        //  SVG RENDERER
        //--------------------------------------------------------------------
        _renderRailSvg: function () {

            const oHtml = this.byId("railSvg");
            const W = 1000, H = 140;
            const leftPad = 100, rightPad = 100;

            const n = this.aSteps.length;
            const stepSpacing = (W - leftPad - rightPad) / (n - 1);
            const centerY = H / 2;
            const radius = 26;

            let positions = [];
            for (let i = 0; i < n; i++) {
                positions.push(leftPad + i * stepSpacing);
            }

            // Begin SVG
            let svg = `
                <svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}"
                    xmlns="http://www.w3.org/2000/svg">
            `;

            // Base grey line
            svg += `
                <line x1="${leftPad}" y1="${centerY}"
                      x2="${W - rightPad}" y2="${centerY}"
                      stroke="#d0d0d0" stroke-width="8" stroke-linecap="round"/>
            `;

            //---------------------------------------------------------------
            // CONNECTOR LINES
            //---------------------------------------------------------------
            for (let i = 0; i < n - 1; i++) {

                const left = this.aSteps[i].status;
                const right = this.aSteps[i + 1].status;

                let color = "#d0d0d0";
                let animate = false;

                if (left === "Success" && right === "Success") color = "#28a745";
                else if (left === "Success" && right === "Warning") {
                    color = "#f39c12";
                    animate = true;
                }
                else if (left === "Error" || right === "Error") color = "#bb0000";

                svg += `
                    <line x1="${positions[i]}" y1="${centerY}"
                          x2="${positions[i + 1]}" y2="${centerY}"
                          stroke="${color}"
                          stroke-width="8" stroke-linecap="round"
                          stroke-dasharray="1000"
                          stroke-dashoffset="${animate ? 1000 : 0}">
                        ${animate ? '<animate attributeName="stroke-dashoffset" from="1000" to="0" dur="4s" fill="freeze"/>' : ''}
                    </line>
                `;
            }

            //---------------------------------------------------------------
            // CIRCLES & LABELS
            //---------------------------------------------------------------
            for (let i = 0; i < n; i++) {

                const st = this.aSteps[i].status;
                let fill = "#d0d0d0";

                if (st === "Success") fill = "#28a745";
                else if (st === "Warning") fill = "#f39c12";
                else if (st === "Error") fill = "#bb0000";
                else if (st === "Information") fill = "#9e9e9e";

                svg += `
                    <circle cx="${positions[i]}" cy="${centerY}" r="${radius}"
                            fill="${fill}" stroke="#fff" stroke-width="3"/>
                `;

                // Step number/label
                svg += `
                    <text x="${positions[i]}" y="${centerY + 5}" text-anchor="middle"
                          fill="#fff" font-weight="bold" font-size="16">${i + 1}</text>
                `;

                // Clickable step subtitle
                if (st === "Success") {
                    svg += `
                        <text x="${positions[i]}" y="${centerY + 45}"
                              text-anchor="middle" fill="#555"
                              font-size="14" font-weight="bold">
                              ${this.aSteps[i].subtitle}
                        </text>
                    `;
                } else {
                    svg += `
                        <text x="${positions[i]}" y="${centerY + 45}"
                              text-anchor="middle"
                              fill="#0a6ed1"
                              font-size="14" font-weight="bold"
                              style="cursor:pointer; text-decoration:underline;"
                              onclick="_statusStepClick(${i})">
                              ${this.aSteps[i].subtitle}
                        </text>
                    `;
                }
            }

            svg += `</svg>`;
            oHtml.setContent(svg);
        },
    });
});