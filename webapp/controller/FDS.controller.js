sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    'sap/m/MessageToast',
    "zsdlctool/util/CodeValidator",
    "zsdlctool/util/Formatter",
    "sap/ui/core/routing/History",
    "sap/m/IllustratedMessage",
    "zsdlctool/service/ClaudeService"  // ADD THIS
], function (Controller, MessageBox, MessageToast, CodeValidator, Formatter, History, IllustratedMessage, ClaudeService) {
    "use strict";

    const allowedExtensions = ["js", "xml", "json", "html", "css", "md", "properties"];
    const OPENAI_URL = "https://api.openai.com/v1/chat/completions";   // Responses API
    const OPENAI_MODEL = "gpt-4o-mini";                          // model to use
    const MAX_TURNS = 8;                                         // memory window (user+assistant pairs)
    return Controller.extend("zsdlctool.controller.FDS.ChatView", {
        onAPISelect: function () {
            const oSelect = sap.ui.core.Fragment.byId("apiFrag", "apiSelect");
            const sApiKey = oSelect.getSelectedKey();

            if (!sApiKey) {
                sap.m.MessageToast.show("Please select an API.");
                return;
            }

            this.API_KEY = sApiKey;   // store selected API key

            // ⭐ Save in localStorage
            localStorage.setItem("API_KEY", sApiKey);

            this._APIDIALOG.close();
        },

        onInit: async function () {
            this._claudeService = new ClaudeService();
            this._claudeService.setApiKey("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");  // Your Claude API key
            if (!this._snapshotCaptured) {
                this._defaultState = this.captureDefaultState(this.getView());
                this._snapshotCaptured = true;   // prevent future captures
            } else {
                this.resetToDefaultState();
            }

            const savedApiKey = localStorage.getItem("API_KEY");

            if (savedApiKey) {
                this.API_KEY = savedApiKey;
                console.log("API loaded from storage:", savedApiKey);
            } else {
                this.loadAPI();
            }

            this.busy();
            this.getOwnerComponent().getRouter()
                .getRoute("FDS")
                .attachPatternMatched(this._onObjectMatched, this);
            // sap.ui.core.BusyIndicator.show(0);
            this.s4 = [
                {
                    "title": "ATC"
                },
                {
                    "title": "Code Profiler"
                },
                {
                    "title": "ODR"
                },
                {
                    "title": "Peer Review Form"
                }
            ];

            this.files = {};

            let oMessage = new sap.m.IllustratedMessage({
                illustrationType: sap.m.IllustratedMessageType.NoTasks,
                title: "Perform S4 Validation",
                description: ""
            });

            this.byId("msgPageWrapper").addContent(oMessage);
            const url = `https://api.github.com/users/prakash444423/repos`;

            const res = await fetch(url);
            if (!res.ok) throw new Error("GitHub API failed");

            const json = await res.json();

            let model = new sap.ui.model.json.JSONModel(json);
            this.getView().byId("repo").setModel(model);



            // Get the control instance
            let oPage = this.getView().byId("reviewTab");
            let jQPage = oPage.$();
            let PDF = this.byId("nav");
            // Use the jQuery .height() method to get the computed height in pixels
            let iPageHeight = jQPage.height();
            // Log or use the height
            console.log("The page height is: " + iPageHeight + "px");
            let pHeight = 160;
            // debugger
            var h = iPageHeight - pHeight;
            // var w = window.innerWidth - 20;
            PDF.setHeight(h + "px");
            // PDF.setWidth(w + "px");
            window.addEventListener("resize", () => {
                let jQPage = oPage.$();
                PDF.setHeight(jQPage.height() - pHeight + "px");
            });

            // 1️⃣ Fix: Handle page reload manually
            // this._handleReloadSelection();

            let Keys = {
                "checkedRequest": "Checked Request",
                "requestOwner": "Request Owner",
                "objectType": "Object Type",
                "objectName": "Object Name",
                "refObject": "Ref. Object",
                "refObjectName": "Ref. Object Name",
                "severity": "Severity",
                "status": "Status",
                "missingTransport": "Missing Transport"
            }
            let ODR = [
                {
                    "checkedRequest": "A4HK902103",
                    "requestOwner": "S4ABAP67",
                    "objectType": "PROG",
                    "objectName": "ZDELETE_ALL_ZCODE_REVIEW_HDR",
                    "refObject": "",
                    "refObjectName": "",
                    "severity": "●○○",
                    "status": "Original in target"
                },
                {
                    "checkedRequest": "A4HK902103",
                    "requestOwner": "S4ABAP67",
                    "objectType": "PROG",
                    "objectName": "ZGENERATE_GUID_FOR_ZCODE_HDR",
                    "refObject": "",
                    "refObjectName": "",
                    "severity": "●○○",
                    "status": "Original in target"
                },
                {
                    "checkedRequest": "A4HK902103",
                    "requestOwner": "S4ABAP67",
                    "objectType": "PROG",
                    "objectName": "Z_OPEN_SALES_ORDERS_ALV",
                    "refObject": "",
                    "refObjectName": "",
                    "severity": "●○○",
                    "status": "Original in target"
                }
            ];
            this.bindTable(Keys, ODR, "ODR", "_IDGenTable");


            let atcResults = [
                {
                    "Priority": 1,
                    "CheckTitle": "Analysis of WHERE Condition in UPDATE and DELETE",
                    "CheckMessage": "Large table ...: NO WHERE condition",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Search problematic statements for result of SELECT/OPEN CURSOR without ORDER BY",
                    "CheckMessage": "ALV Call at ... line ...",
                    "ObjectName": "Z_OPEN_SALES_ORDERS_ALV",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Prerequisites for the extended program check (SLIN)",
                    "CheckMessage": "Inconsistency in the SAP configuration of time zones",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Prerequisites for the extended program check (SLIN)",
                    "CheckMessage": "Inconsistency in the SAP configuration of time zones",
                    "ObjectName": "ZGENERATE_GUID_FOR_ZCODE_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Prerequisites for the extended program check (SLIN)",
                    "CheckMessage": "Inconsistency in the SAP configuration of time zones",
                    "ObjectName": "Z_OPEN_SALES_ORDERS_ALV",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZDELETE_ALL_ZCODE_REVIEW_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZGENERATE_GUID_FOR_ZCODE_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZGENERATE_GUID_FOR_ZCODE_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "ZGENERATE_GUID_FOR_ZCODE_H",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                },
                {
                    "Priority": 3,
                    "CheckTitle": "Extended Program Check (SLIN)",
                    "CheckMessage": "Text element missing in a character string",
                    "ObjectName": "Z_OPEN_SALES_ORDERS_ALV",
                    "ObjectType": "PROG",
                    "ExemptionState": "S4ABAP67",
                    "ContactPerson": "S4ABAP67",
                    "Package": "Z_ABAP_S4HAN",
                    "ObjectResponsible": "S4ABAP67",
                    "LastChangedBy": "S4ABAP67"
                }
            ];
            this.bindTable({
                "Priority": "Priority",
                "CheckTitle": "Check Title",
                "CheckMessage": "Check Message",
                "ObjectName": "Object Name",
                "ObjectType": "Object Type",
                "ExtendedProgramCheck": "Extended Program Check",
                "ContactPerson": "Contact Person",
                "Package": "Package",
                "ObjectResponsible": "Object Responsible",
                "LastChangedBy": "Last Changed By"
            }, atcResults, "ATC", "atcTable");

            let Data = [
                {
                    "ApproverLevel": "Mandatory",
                    "Type": "Flaw",
                    "Impact": "Very high",
                    "Domain": "Performance",
                    "TestCase": "SUBMIT Statement in a Loop",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Mandatory",
                    "Type": "Flaw",
                    "Impact": "High",
                    "Domain": "Security",
                    "TestCase": "Usage of DB Tables without Authorization Groups",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Maintainability",
                    "TestCase": "Usage of single-field Structures",
                    "Quantity": 2
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Security",
                    "TestCase": "Usage of DB Tables without Authorization Groups",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Security",
                    "TestCase": "Usage of Critical ABAP Modules - Security (Customized)",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Robustness",
                    "TestCase": "Untyped Subroutine (FORM) Parameters",
                    "Quantity": 12
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Performance",
                    "TestCase": "SELECT SINGLE in a Loop (HANA)",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Performance",
                    "TestCase": "READ TABLE on 'Standard Tables' without BINARY SEARCH",
                    "Quantity": 20
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Medium",
                    "Domain": "Performance",
                    "TestCase": "Incomplete Index in WHERE Condition (DB Read Access)",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Low",
                    "Domain": "Robustness",
                    "TestCase": "Usage of MOVE-CORRESPONDING",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Low",
                    "Domain": "Performance",
                    "TestCase": "SELECT SINGLE in a Loop (HANA)",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Low",
                    "Domain": "Maintainability",
                    "TestCase": "Programs with insufficient Comment/Code Ratio",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Flaw",
                    "Impact": "Low",
                    "Domain": "Maintainability",
                    "TestCase": "Micro Module",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "Very high",
                    "Domain": "Maintainability",
                    "TestCase": "Overlong Module",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "High",
                    "Domain": "Maintainability",
                    "TestCase": "Overlong Module",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "High",
                    "Domain": "Robustness",
                    "TestCase": "Malfunctioning DELETE ADJACENT DUPLICATES (Missing SORT)",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "High",
                    "Domain": "Maintainability",
                    "TestCase": "Hard-coded Text in MESSAGE ... WITH",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "High",
                    "Domain": "Performance",
                    "TestCase": "Database Modifications in a Loop",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Optional",
                    "Type": "Potential A",
                    "Impact": "Medium",
                    "Domain": "Performance",
                    "TestCase": "Usage of SELECT *",
                    "Quantity": 1
                }, {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "Very",
                    "TestCase": "high Security Generic ABAP Module Calls",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "High",
                    "TestCase": "Security Missing AUTHORITY-CHECK in Reports",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "High",
                    "TestCase": "Security Missing AUTHORITY-CHECK in Function Modules",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "High",
                    "TestCase": "Security Missing AUTHORITY-CHECK in Dialog Modules",
                    "Quantity": 1
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "Medium",
                    "TestCase": "Maintainability Excessive Line Length",
                    "Quantity": 3
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "B",
                    "Domain": "Low",
                    "TestCase": "Maintainability Improper Comment / Code Ratio",
                    "Quantity": 6
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Potential",
                    "Impact": "Info",
                    "Domain": "Security",
                    "TestCase": "All Database Accessing Statements (WRITE Access)",
                    "Quantity": 2
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Information",
                    "Impact": "Info",
                    "Domain": "Security",
                    "TestCase": "All Database Accessing Statements (READ Access)",
                    "Quantity": 4
                },
                {
                    "ApproverLevel": "Information",
                    "Type": "Information",
                    "Impact": "Info",
                    "Domain": "Security",
                    "TestCase": "All AUTHORITY-CHECKS",
                    "Quantity": 6
                }
            ];

            this.bindTable({
                "ApproverLevel": "Approver Level",
                "Type": "Type",
                "Impact": "Impacth",
                "Domain": "Domain",
                "TestCase": "Test Case",
                "Quantity": "Quantity"
            }, Data, "Profiler", "findingTable");
            let oModel = new sap.ui.model.json.JSONModel({ "ODR": ODR.length, "ATC": atcResults.length, "Profiler": Data.length });
            this.getView().setModel(oModel, "second");


            // Get the control instance
            let pg = this.getView().byId("fds");
            let jQ = pg.$();
            let editor = this.byId("pscodeText");
            // Use the jQuery .height() method to get the computed height in pixels
            let iPH = jQ.height();
            // Log or use the height
            console.log("The pseudoPage height is: " + iPH + "px");
            let pH = 160;
            // debugger
            var h = iPH - pH;
            // var w = window.innerWidth - 20;
            editor.setHeight(h + "px");
            // editor.setWidth(w + "px");
            window.addEventListener("resize", () => {
                let jQ = pg.$();
                editor.setHeight(jQ.height() - pH + "px");
            });
        },
        loadAPI: function () {
            let API = [{
                apiKey: "",
                apiText: ""
            }, {
                apiKey: "Bearer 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",
                apiText: "API 1"
            }, {
                apiKey: "Bearer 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",
                apiText: "API 2"
            }, {
                apiKey: "Bearer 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",
                apiText: "API 3"
            }, {
                apiKey: "Bearer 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",
                apiText: "API 4"
            }, {
                apiKey: "Bearer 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",
                apiText: "API 5"
            }, {
                apiKey: "Bearer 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",
                "apiText": "API 6"
            }];

            if (!this._APIDIALOG || !this.API_KEY) {
                sap.ui.core.Fragment.load({
                    id: "apiFrag",
                    name: "zsdlctool.Fragments.API",
                    controller: this
                }).then(dialog => {
                    this._APIDIALOG = dialog;
                    this.getView().addDependent(dialog);
                    this._APIDIALOG.setModel(new sap.ui.model.json.JSONModel(API));
                    // ⭐ AUTO-SELECT STORED KEY
                    this._setStoredAPIKey();
                    this._APIDIALOG.open();
                });

            } else {
                // ⭐ AUTO-SELECT STORED KEY
                this._setStoredAPIKey();
                this._APIDIALOG.open();
            }
        },
        onAPIClose: function () {
            this._APIDIALOG.close();
        },
        _setStoredAPIKey: function () {
            const savedKey = localStorage.getItem("API_KEY");

            if (!savedKey) return; // nothing saved yet

            // Get Select control from fragment
            const oSelect = sap.ui.core.Fragment.byId("apiFrag", "apiSelect");

            // If this executes before binding is ready, select won't happen → so do after a delay
            setTimeout(() => {
                oSelect.setSelectedKey(savedKey);
            }, 0);
        },

        busy: function () {
            sap.ui.core.BusyIndicator.show(0);
        },
        hide: function () {
            sap.ui.core.BusyIndicator.hide(0);
        },
        // onAfterRendering: function () {
        _onObjectMatched: function (oEvent) {
            console.log("FDS Route Triggered!");

            this.sKey = decodeURIComponent(oEvent.getParameter("arguments").key);

            console.log("Received key:", this.sKey);

            let rec = this.getView().getModel("local").getProperty("/records");
            this.byId("_IDGenList").setVisible(false);

            this.byId("fileList").setVisible(false);
            const oGlobalModel = this.getOwnerComponent().getModel("global");
            let storedId = localStorage.getItem("selectedRicefId");

            if (!oGlobalModel.getProperty("/currentRicefId") && storedId) {
                oGlobalModel.setProperty("/currentRicefId", storedId);
            }

            const index = rec.findIndex(r => r.ricefId === this.getOwnerComponent().getModel("global").getProperty("/currentRicefId"));

            if (this.sKey === "Code Review" && rec[index].app === 1) {
                this.byId("sapApp").setVisible(false);
                this.byId("j").setVisible(true);
            } else {
                this.byId("sapApp").setVisible(true);
                this.byId("j").setVisible(false);
            }

            let Tab = this.byId("processTab");

            const aItems = Tab.getItems();

            // Loop through all IconTabFilters
            aItems.forEach(item => {
                if (item.getKey() === this.sKey) {
                    item.setVisible(true);      // show ONLY the matching tab
                } else {
                    item.setVisible(false);     // hide all others
                }
            });

            setTimeout(() => {
                Tab.setSelectedKey(this.sKey);

                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        this.byId("processTab").getSelectedKey(),
                        "Warning"
                    );
                });
                this.byId("radio").setSelectedIndex(index === -1 ? index : rec[index].app);
                this.hide();
            }, 200); // 200ms is enough
        },
        onRepoSelected: function (e) {

            let key = e.getParameters().selectedItem.getKey();

            let URL = "https://github.com/prakash444423/" + key;

            this.byId("repoUrlInput").setValue(URL);
        },
        formatter: Formatter,
        _buildProjectTree: function (files) {
            const root = {
                name: "quiz-app",
                type: "folder",
                nodes: []
            };

            Object.keys(files).forEach(filename => {
                // Detect folder by file extension
                let folder = "root";
                if (filename.includes(".view.xml")) folder = "view";
                else if (filename.includes(".controller.js")) folder = "controller";
                else if (filename.includes(".json")) folder = "model";
                else if (filename.includes(".css")) folder = "css";
                else folder = "root";
                // Find or create folder node
                let folderNode = root.nodes.find(n => n.name === folder);
                if (!folderNode) {
                    folderNode = { name: folder, type: "folder", nodes: [] };
                    root.nodes.push(folderNode);
                }

                // Add the file inside folder
                folderNode.nodes.push({
                    name: filename,
                    type: "file",
                    code: files[filename]
                });
            });
            return new sap.ui.model.json.JSONModel(root);
        },
        onFileSelect: function (oEvent) {
            const oItem = oEvent.getParameter("listItem"); // ✅ get pressed Tree item
            const oCtx = oItem.getBindingContext();
            let path = oCtx.getPath();
            debugger
            let index = Number(path.split("/")[2].trim());
            if (!oCtx) {
                console.warn("No binding context for clicked item");
                return;
            }

            const data = oCtx.getObject();
            const oTree = this.byId("projectTree");
            // Expand/collapse folders
            if (data.type === "folder") {
                var bIsExpanded = oTree.getExpanded(path);
                // oTree.expand(oItem)
                // const oTree = this.byId("projectTree");
                // const index = oTree.indexOfItem(oItem);
                if (bIsExpanded) {
                    oTree.collapse(index);
                } else {
                    oTree.expand(index);
                }
                return;
            }

            // Show file content
            const oEditor = this.byId("code");
            const fileName = data.name.toLowerCase();
            let lang = "text";
            if (fileName.endsWith(".xml")) lang = "xml";
            else if (fileName.endsWith(".js")) lang = "javascript";
            else if (fileName.endsWith(".json")) lang = "json";
            else if (fileName.endsWith(".css")) lang = "css";
            else if (fileName.endsWith(".html")) lang = "html";
            else if (fileName.endsWith(".abap")) lang = "abap";

            oEditor.setType(lang);
            oEditor.setValue(data.code || "");
            this.byId("selectedFile").setText("Viewing: " + data.name);
        },
        onValidateCode: async function () {

            const oModel = this.getView().getModel();
            const oDialog = this.byId("validationDialog");
            const oProgress = this.byId("progressBar");
            const oStatusText = this.byId("validationStatusText");
            const oTable = this.byId("resultsTable");

            // 1️⃣ Get all file objects
            const files = this._getAllFiles(oModel.getProperty("/nodes"));

            const total = files.length;
            let processed = 0;
            const results = [];

            // 2️⃣ Reset dialog UI
            oProgress.setPercentValue(0);
            oProgress.setDisplayValue("0%");
            oProgress.setState("Information");

            oStatusText.setText(`Found ${total} file(s). Preparing validation...`);

            oTable.setModel(new sap.ui.model.json.JSONModel({ results: [] }));

            oDialog.open();

            // 3️⃣ Validate each file
            for (const file of files) {

                // Status text: which file is being validated
                oStatusText.setText(
                    `Validating ${processed + 1} of ${total}: ${file.fileName}`
                );

                // animate slow-ish
                await new Promise(res => setTimeout(res, 150));

                // Skip unsupported files
                if (CodeValidator.shouldValidate(file.fileName)) {

                    const issues = CodeValidator.validateFile(file.fileName, file.code);

                    if (issues.length === 0) {
                        results.push({
                            fileName: file.fileName,
                            folder: file.folder,
                            criticality: "Success",
                            message: "No issues found"
                        });
                    } else {
                        // Expand multiple issues
                        issues.forEach(issue => {
                            results.push({
                                fileName: file.fileName,
                                folder: file.folder,
                                criticality: issue.severity === "error" ? "Critical"
                                    : issue.severity === "warn" ? "Warning"
                                        : "Information",
                                line: issue.line || "-",   // 👈 show line, or "-" if null
                                message: issue.message
                            });
                        });
                    }

                } else {
                    results.push({
                        fileName: file.fileName,
                        folder: file.folder,
                        criticality: "Information",
                        message: "File skipped (not a source file)"
                    });
                }

                processed++;

                // Update progress bar
                const percent = Math.round((processed / total) * 100);
                oProgress.setPercentValue(percent);
                oProgress.setDisplayValue(`${percent}%`);

                if (percent === 100) {
                    oProgress.setState("Success");
                    oStatusText.setText(
                        `Validation Completed — ${total} file(s) checked`
                    );
                }

                // Update results in table
                oTable.getModel().setProperty("/results", results);
            }
        },

        _getAllFiles: function (nodes, folder = "") {
            let files = [];
            nodes.forEach(n => {
                if (n.type === "folder") {
                    files = files.concat(this._getAllFiles(n.nodes || [], n.name));
                } else if (n.type === "file") {
                    files.push({
                        fileName: n.name,
                        folder: folder,
                        code: n.code
                    });
                }
            });
            return files;
        },

        _validateSingleFile: function (file) {
            // Simple validation rules – replace with your real logic
            let criticality = "Success";
            let message = "File looks good.";

            if (!file.code || file.code.trim().length === 0) {
                criticality = "Critical";
                message = "File is empty.";
            } else if (file.fileName.endsWith(".js") && !file.code.includes("sap.ui.define")) {
                criticality = "Warning";
                message = "Missing 'sap.ui.define' in controller file.";
            } else if (file.fileName.endsWith(".xml") && !file.code.includes("<mvc:View")) {
                criticality = "Warning";
                message = "XML view missing root <mvc:View> tag.";
            } else if (file.fileName.endsWith(".json")) {
                try {
                    JSON.parse(file.code);
                } catch (err) {
                    criticality = "Critical";
                    message = "Invalid JSON format.";
                }
            }

            return {
                fileName: file.fileName,
                folder: file.folder,
                criticality: criticality,
                message: message
            };
        },

        onCloseValidationDialog: function () {
            this.byId("validationDialog").close();
        },
        onFileSelected: function (oEvent) {
            const file = oEvent.getParameter("files")[0];
            if (!file) return;
            let List = this.byId("list");
            if (file.name.includes(".pdf")) {
                List.setIcon("/images/pdf.webp")
            } else {
                List.setIcon("/images/word.png")
            }
            List.setTitle(file.name);
            // List.setTitle("File Name:");
            this.byId("fileList").setVisible(true);
            this._selectedFile = file;
        },
        onSendMessage: async function () {
            await this._claudeService.generatePromptFromFDS({
                file: this._selectedFile,
                systemType: "S4",  // or "CAPM"
                onDelta: function (delta, accumulated) {
                    // Update UI with streaming response
                    that.byId("promptText").setHtmlText(accumulated);
                },
                onDone: function (fullResponse) {
                    console.log("Done:", fullResponse);
                },
                onError: function (error) {
                    console.error("Error:", error);
                }
            });
        },
        // onSendMessage: async function () {
        //     const oTextArea = this.byId("userPromp");
        //     const sMessage = oTextArea.getValue().trim();

        //     if (!this._selectedFile || this.byId("radio").getSelectedIndex() === -1) {

        //         MessageBox.error("Please Select File/System to Proceed.");

        //         return

        //     };

        //     // this.byId("_IDGenList").setVisible(true);

        //     // let Prompts = [
        //     //     { "title": "Step 1:", "detail": "sample ALV report which display open sales orders based on created on, item level division, material or sales order and output as sales order, item, material, quanity, plant in sap abap." },
        //     //     { "title": "Step 1:  Use /cap-gen-app Command", "detail": "Create a risk management app that includes risks and their corresponding mitigations, with each risk linked to a mitigation. Sample data is required. The impact of each risk should range from 1 to 20,000 dollars, but no initial sample value is needed for criticality; instead, it should be calculated based solely on the impact. If the impact of a current risk exceeds 10,000 dollars and is the highest among all risks, set the criticality to 1; otherwise, set it to 2." }

        //     // ];
        //     // let prom = Prompts[this.byId("radio").getSelectedIndex()];

        //     // // var oModel = new sap.ui.model.json.JSONModel("util/data.json");
        //     // // this.getView().setModel(oModel, "steps");
        //     // this.byId("f").setTitle(prom.title);
        //     // this.byId("f").setDescription(prom.detail);
        //     // this.byId("copyPrompt").setEnabled(true);

        //     // return;


        //     sap.ui.core.BusyIndicator.show(0);
        //     // Add user text msg


        //     /** ✅ 1️⃣ ATTACH FILE IF SELECTED **/
        //     let fileId = null;
        //     if (this._selectedFile) {
        //         try {
        //             fileId = await this._uploadFileToOpenAI(this._selectedFile);
        //             console.log("✅ File Uploaded → file_id:", fileId);
        //             this._selectedFile = null;
        //             this.byId("fileUploader")?.clear();
        //         } catch (err) {
        //             console.error("❌ File upload failed:", err);
        //         }
        //     }

        //     /** ✅ 2️⃣ BUILD MESSAGE PAYLOAD **/
        //     let chatContent = [];
        //     let Prompt = "";
        //     if (this.byId("radio").getSelectedIndex() === 0) {
        //         Prompt = "Generate a prompt to create program based on the Design Document. ###i dont need any explanation. just give me prompt"
        //     }

        //     if (this.byId("radio").getSelectedIndex() === 1) {
        //         Prompt = "Generate a prompt to create a fiori application based on the Design Document. ###i dont need any explanation. just give me prompt"
        //     }

        //     if (Prompt) {
        //         chatContent.push({ type: "text", text: Prompt });
        //     }

        //     if (fileId) {
        //         // chatContent.push({ type: "file", file_id: fileId });

        //         chatContent.push({
        //             type: "file",
        //             file: {
        //                 "file_id": fileId
        //             }
        //         });
        //     }


        //     /** ✅ 3️⃣ STREAM CHAT RESPONSE **/
        //     try {
        //         const res = await fetch(OPENAI_URL, {
        //             method: "POST",
        //             headers: {
        //                 "Content-Type": "application/json",
        //                 "Authorization": this.API_KEY
        //             },
        //             body: JSON.stringify({
        //                 model: OPENAI_MODEL,          // ✅ "gpt-5" / "gpt-4.1-mini" / etc
        //                 stream: true,
        //                 messages: [
        //                     {
        //                         role: "user",
        //                         content: chatContent
        //                     }
        //                 ]
        //             })
        //         });

        //         // -------------------------
        //         // 🔥 CHECK FOR API FAILURE
        //         // -------------------------
        //         if (!res.ok) {
        //             const errorData = await res.json().catch(() => ({}));
        //             this._handleOpenAIError(errorData, res.status);
        //             return;
        //         }
        //         const reader = res.body.getReader();
        //         const decoder = new TextDecoder();
        //         let buffer = "", raw = "";

        //         while (true) {
        //             const { value, done } = await reader.read();
        //             if (done) break;

        //             buffer += decoder.decode(value, { stream: true });
        //             const frames = buffer.split("\n\n");
        //             buffer = frames.pop() || "";

        //             for (const frame of frames) {
        //                 const dataLine = frame.split("\n").find(l => l.startsWith("data:"));
        //                 if (!dataLine) continue;

        //                 const payloadStr = dataLine.replace(/^data:\s*/, "").trim();
        //                 if (!payloadStr) continue;

        //                 if (payloadStr === "[DONE]") {
        //                     sap.ui.core.BusyIndicator.hide(0);
        //                     this.byId("copyPrompt").setEnabled(true);
        //                     // this.isLoading = false;
        //                     // this.byId("sendButton").setEnabled(true);
        //                 }

        //                 try {
        //                     const evt = JSON.parse(payloadStr);
        //                     const delta = evt?.choices?.[0]?.delta?.content;
        //                     if (delta) {
        //                         raw += delta;
        //                         sap.ui.core.BusyIndicator.hide(0);
        //                         this.byId("infLabel").setVisible(true);
        //                         this.byId("promptText").setHtmlText(this._formatBotMessage(raw));
        //                     }
        //                 } catch (err) {
        //                     console.error("JSON parse error:", err);
        //                 }
        //             }
        //         }
        //     } catch (err) {
        //         sap.ui.core.BusyIndicator.hide(0);
        //         this._handleError(err);
        //     }
        // },
        onCodeAccept: function () {

            if (!this.byId("text").getValue()) {
                MessageBox.error("Please Enter Prompt first.")
            }


            // const oFT = this.byId("codeText");

            if (!this.byId("genCode").getValue()) {
                sap.m.MessageToast.show("Code block not found");
                return;
            }

            // // get the HTML inside FormattedText
            // const html = oFT.getHtmlText();

            // // parse the HTML
            // const temp = document.createElement("div");
            // temp.innerHTML = html;

            // // get <pre><code> text inside
            // const code = temp.querySelector("pre code");

            // if (!code) {
            //     sap.m.MessageToast.show("No code block found");
            //     return;
            // }

            // const text = code.innerText;

            // copy to clipboard
            navigator.clipboard.writeText(this.byId("genCode").getValue())
                .then(() => sap.m.MessageToast.show("Code copied!"))
                .catch(() => sap.m.MessageToast.show("Failed to copy"));


            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    this.byId("processTab").getSelectedKey(),
                    "Success"
                );
            });

            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    "Generate Code",
                    "Success"
                );
            });


        },
        onPseudoAccept: function () {
            if (!this.byId("pscodeText").getValue()) {
                sap.m.MessageToast.show("Pseudo Code not found.");
                return;
            }

            // // get the HTML inside FormattedText
            // const html = oFT.getHtmlText();

            // // parse the HTML
            // const temp = document.createElement("div");
            // temp.innerHTML = html;

            // // get <pre><code> text inside
            // const code = temp.querySelector("pre code");

            // if (!code) {
            //     sap.m.MessageToast.show("No code block found");
            //     return;
            // }

            // const text = code.innerText;

            // copy to clipboard
            navigator.clipboard.writeText(this.byId("pscodeText").getValue())
                .then(() => sap.m.MessageToast.show("Code copied!"))
                .catch(() => sap.m.MessageToast.show("Failed to copy"));


            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    this.byId("processTab").getSelectedKey(),
                    "Success"
                );
            });
        },
        onGenerateCode: async function () {
            await this._claudeService.generateCode({
                prompt: this.byId("text").getValue(),
                systemType: "S4",
                onDelta: function (delta, accumulated) {
                    that.byId("genCode").setValue(accumulated);
                }
            });
        },
        // onGenerateCode: async function () {
        //     const oTextArea = this.byId("text");
        //     const sMessage = oTextArea.getValue().trim();

        //     if (!sMessage) {

        //         MessageBox.error("Please Enter Prompt to Generate Code...");

        //         return

        //     };

        //     this.busy();

        //     //             // Get the control instance
        //     //             let oPage = this.getView().byId("fds");
        //     //             let jQPage = oPage.$();
        //     //             let PDF = this.byId("s4Code");
        //     //             // Use the jQuery .height() method to get the computed height in pixels
        //     //             let iPageHeight = jQPage.height();
        //     //             // Log or use the height
        //     //             console.log("The page height is: " + iPageHeight + "px");
        //     //             let pHeight = 200;
        //     //             // debugger
        //     //             var h = iPageHeight - pHeight;
        //     //             // var w = window.innerWidth - 20;
        //     //             PDF.setHeight(h + "px");
        //     //             // PDF.setWidth(w + "px");
        //     //             window.addEventListener("resize", () => {
        //     //                 let jQPage = oPage.$();
        //     //                 PDF.setHeight(jQPage.height() - pHeight + "px");
        //     //             });

        //     //             this.byId("s4Code").setVisible(true);
        //     //             this.byId("s4Code").setValue(`*&---------------------------------------------------------------------*
        //     // *& Report Z_OPEN_SALES_ORDERS_ALV
        //     // *&---------------------------------------------------------------------*
        //     // *&
        //     // *&---------------------------------------------------------------------*
        //     // REPORT Z_OPEN_SALES_ORDERS_ALV.

        //     // TABLES: vbak, vbap.

        //     // "---------------------------------------------------------------
        //     // " Selection Screen
        //     // "---------------------------------------------------------------
        //     // SELECT-OPTIONS: s_erdat FOR vbak-erdat,
        //     //                 s_spart FOR vbap-spart,
        //     //                 s_matnr FOR vbap-matnr,
        //     //                 s_vbeln FOR vbak-vbeln.

        //     // "---------------------------------------------------------------
        //     // " Internal Table Structure
        //     // "---------------------------------------------------------------
        //     // TYPES: BEGIN OF ty_so,
        //     //          vbeln   TYPE vbak-vbeln,
        //     //          posnr   TYPE vbap-posnr,
        //     //          matnr   TYPE vbap-matnr,
        //     //          kwmeng  TYPE vbap-kwmeng,
        //     //          werks   TYPE vbap-werks,
        //     //        END OF ty_so.

        //     // DATA: lt_so TYPE TABLE OF ty_so,
        //     //       lo_alv TYPE REF TO cl_salv_table.

        //     // "---------------------------------------------------------------
        //     // " START-OF-SELECTION
        //     // "---------------------------------------------------------------
        //     // START-OF-SELECTION.

        //     //   SELECT vbak~vbeln,
        //     //          vbap~posnr,
        //     //          vbap~matnr,
        //     //          vbap~kwmeng,
        //     //          vbap~werks
        //     //     FROM vbak
        //     //     INNER JOIN vbap
        //     //       ON vbak~vbeln = vbap~vbeln
        //     //     WHERE vbak~erdat IN @s_erdat
        //     //       AND vbap~spart IN @s_spart
        //     //       AND vbap~matnr IN @s_matnr
        //     //       AND vbak~vbeln IN @s_vbeln
        //     //       AND vbak~faksk = ''    " Not billed

        //     //     INTO TABLE @lt_so.

        //     //   IF sy-subrc <> 0.
        //     //     MESSAGE 'No open sales orders found' TYPE 'I'.
        //     //     LEAVE LIST-PROCESSING.
        //     //   ENDIF.

        //     // "---------------------------------------------------------------
        //     // " Display ALV
        //     // "---------------------------------------------------------------
        //     //   TRY.
        //     //       cl_salv_table=>factory(
        //     //         IMPORTING
        //     //           r_salv_table = lo_alv
        //     //         CHANGING
        //     //           t_table      = lt_so ).

        //     //       lo_alv->get_columns( )->set_optimize( abap_true ).
        //     //       lo_alv->display( ).

        //     //     CATCH cx_salv_msg INTO DATA(lx_msg).
        //     //       MESSAGE lx_msg->get_text( ) TYPE 'E'.
        //     //   ENDTRY.
        //     // `);

        //     //             return;

        //     // Add user text msg


        //     /** ✅ 1️⃣ ATTACH FILE IF SELECTED **/
        //     let fileId = null;
        //     if (this._selectedFile) {
        //         try {
        //             fileId = await this._uploadFileToOpenAI(this._selectedFile);
        //             console.log("✅ File Uploaded → file_id:", fileId);
        //             this._selectedFile = null;
        //             this.byId("fileUploader")?.clear();
        //         } catch (err) {
        //             console.error("❌ File upload failed:", err);
        //         }
        //     }

        //     /** ✅ 2️⃣ BUILD MESSAGE PAYLOAD **/
        //     let chatContent = [];

        //     if (sMessage) {
        //         chatContent.push({ type: "text", text: sMessage });
        //     }

        //     if (fileId) {
        //         // chatContent.push({ type: "file", file_id: fileId });

        //         chatContent.push({
        //             type: "file",
        //             file: {
        //                 "file_id": fileId
        //             }
        //         });
        //     }


        //     /** ✅ 3️⃣ STREAM CHAT RESPONSE **/
        //     try {
        //         const res = await fetch(OPENAI_URL, {
        //             method: "POST",
        //             headers: {
        //                 "Content-Type": "application/json",
        //                 "Authorization": this.API_KEY
        //             },
        //             body: JSON.stringify({
        //                 model: OPENAI_MODEL,          // ✅ "gpt-5" / "gpt-4.1-mini" / etc
        //                 stream: true,
        //                 messages: [
        //                     {
        //                         role: "user",
        //                         content: chatContent
        //                     }
        //                 ]
        //             })
        //         });

        //         // -------------------------
        //         // 🔥 CHECK FOR API FAILURE
        //         // -------------------------
        //         if (!res.ok) {
        //             const errorData = await res.json().catch(() => ({}));
        //             this._handleOpenAIError(errorData, res.status);
        //             return;
        //         }

        //         const reader = res.body.getReader();
        //         const decoder = new TextDecoder();
        //         let buffer = "", raw = "";

        //         while (true) {
        //             const { value, done } = await reader.read();
        //             if (done) break;

        //             buffer += decoder.decode(value, { stream: true });
        //             const frames = buffer.split("\n\n");
        //             buffer = frames.pop() || "";

        //             for (const frame of frames) {
        //                 const dataLine = frame.split("\n").find(l => l.startsWith("data:"));
        //                 if (!dataLine) continue;

        //                 const payloadStr = dataLine.replace(/^data:\s*/, "").trim();
        //                 if (!payloadStr) continue;

        //                 if (payloadStr === "[DONE]") {


        //                     let Code = this.byId("genCode");

        //                     const oFT = this.byId("codeText");

        //                     if (!oFT) {
        //                         sap.m.MessageToast.show("Code block not found");
        //                         return;
        //                     }

        //                     // get the HTML inside FormattedText
        //                     const html = oFT.getHtmlText();

        //                     // parse the HTML
        //                     const temp = document.createElement("div");
        //                     temp.innerHTML = html;

        //                     // get <pre><code> text inside
        //                     const code = temp.querySelector("pre code");

        //                     if (!code) {
        //                         sap.m.MessageToast.show("No code block found");
        //                         return;
        //                     }
        //                     if (code.innerText) {
        //                         Code.setValue(code.innerText);
        //                         this.byId("promBust").setEnabled(true);
        //                         this.hide();
        //                     }


        //                     // this.files = this._parseCodeResponse(raw);
        //                     // const oModel = this._buildProjectTree(this.files);
        //                     // this.getView().setModel(oModel);

        //                     // this.isLoading = false;
        //                     // this.byId("sendButton").setEnabled(true);
        //                 }

        //                 try {
        //                     const evt = JSON.parse(payloadStr);
        //                     const delta = evt?.choices?.[0]?.delta?.content;
        //                     if (delta) {
        //                         raw += delta;
        //                         this.byId("codeText").setHtmlText(this._formatBotMessage(raw));
        //                     }
        //                 } catch (err) {
        //                     console.error("JSON parse error:", err);
        //                 }
        //             }
        //         }
        //     } catch (err) {
        //         sap.ui.core.BusyIndicator.hide(0);
        //         this._handleError(err);
        //     }
        // },
        _handleOpenAIError: function (errorData, statusCode) {
            console.error("OPENAI ERROR:", errorData);

            let userMessage = "API Error. Click 'Open API' in the top-right corner and select a new API key.";

            const message = errorData?.error?.message?.toLowerCase() || "";

            // -----------------------
            // 🔥 OPENAI ERROR MAPPING
            // -----------------------

            if (statusCode === 401) {
                userMessage = "Invalid Credentials Passed.";
            }

            else if (statusCode === 429 || message.includes("quota") || message.includes("exceeded")) {
                userMessage = "Your OpenAI quota has been exceeded. Please select a NEW API key using the 'Open API' button at the top-right.";
            }

            else if (statusCode === 400 && message.includes("model")) {
                userMessage = "The requested model is invalid or not available. Please check your API plan or choose another model.";
            }

            else if (statusCode >= 500) {
                userMessage = "OpenAI server is temporarily unavailable. Try again later.";
            }

            // -----------------------
            // 🔥 SHOW MESSAGEBOX
            // -----------------------
            sap.m.MessageBox.error(userMessage, { title: "OpenAI Error" });
            this.hide();
        },

        onGenerateTestCases: async function () {

            const abapCode = this.byId("tstCase").getValue();

            if (!abapCode) {
                MessageBox.error("Please provide code to run the Test Cases.");
                return;
            }
            this.busy();
            const prompt = `
                            You are an SAP ABAP QA Automation Specialist.
                            Analyze the following ABAP report and generate full structured test cases.

                            Required Output Format:
                            1. Test Case ID  
                            2. Title  
                            3. Objective  
                            4. Preconditions  
                            5. Selection Screen Input  
                            6. Execution Steps  
                            7. Expected Results  
                            8. Negative Test Cases  
                            9. Boundary Cases  
                            10. ALV Output Validation Rules  
                            11. Error/Message Validation

                            ABAP Code:
                            ${abapCode}
                            `;

            try {
                const response = await fetch(OPENAI_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: this.API_KEY
                    },
                    body: JSON.stringify({
                        model: OPENAI_MODEL,     // Or gpt-4.1, gpt-4.1-mini, gpt-4o
                        messages: [
                            { role: "user", content: prompt }
                        ],
                    })
                });
                // -------------------------
                // 🔥 CHECK FOR API FAILURE
                // -------------------------
                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    this._handleOpenAIError(errorData, response.status);
                    return;
                }
                const data = await response.json();
                const aiText = data.choices?.[0]?.message?.content || "No response";
                this.byId("testCaseContainer").setContent('');
                const doc = new jsPDF("p", "pt", "a4", true);//"p", "mm", "a4");

                const pageWidth = doc.internal.pageSize.width;
                const margin = 40;
                const maxWidth = pageWidth - margin * 2;

                doc.setFont("Times");
                doc.setFontSize(12);

                let y = 40;

                aiText.split("\n").forEach(line => {
                    let split = doc.splitTextToSize(line, maxWidth);
                    doc.text(split, margin, y);
                    y += split.length * 16;

                    if (y > 750) {
                        doc.addPage();
                        y = 40;
                    }
                });

                // Download PDF
                // doc.save("ABAP_TestCases.pdf");

                const pdfBlob = doc.output("blob");
                // const url = URL.createObjectURL(pdfBlob);

                // this.byId("testCaseContainer").setContent(
                //     `<iframe src="${url}" width="100%" height="700px"></iframe>`
                // );
                const pdfUrl = URL.createObjectURL(pdfBlob);

                // Height calculation
                let oPage = this.getView().byId("tCase");
                let jQPage = oPage.$();

                let containerHeight = jQPage.height() - 200;   // Your 200px top part
                if (containerHeight < 300) containerHeight = 300; // min height safety

                // Build iframe HTML with dynamic height
                const iframeHTML = `
    <iframe 
        id="testCaseFrame"
        src="${pdfUrl}" 
        style="width:100%; height:${containerHeight}px; border:none;">
    </iframe>
`;

                this.byId("testCaseContainer").setContent(iframeHTML);

                // On resize → update iframe height
                window.addEventListener("resize", () => {
                    let newHeight = oPage.$().height() - 200;
                    if (newHeight < 300) newHeight = 300;

                    const iframe = document.getElementById("testCaseFrame");
                    if (iframe) {
                        iframe.style.height = `${newHeight}px`;
                    }
                });


                // this.byId("testCasesEditor").setValue(aiText);
                this.hide();

            } catch (e) {
                console.error(e);
                sap.m.MessageToast.show("Error generating test cases!");
                this.hide();
            }
        },
        onTcAccept: function () {
            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    this.byId("processTab").getSelectedKey(),
                    "Success"
                );
            });
        },
        _parseCodeResponse: function (aiText) {
            const files = {};
            const lines = aiText.split("\n");
            const codeBlockRegex = /^```(\w+)?$/;
            let insideBlock = false;
            let currentLang = null;
            let currentFilename = null;
            let currentCode = [];
            let lastFilenameHint = null;

            // Match patterns like **Home.view.xml**, `mockData.json`, or File: Home.controller.js
            const filenamePattern = /(\*\*|`)?([\w.\-/]+?\.(xml|js|json|css|html|abap))(\*\*|`)?/i;
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();

                // Detect filename hints before code blocks
                const hintMatch = line.match(filenamePattern);
                if (hintMatch && !insideBlock) {
                    lastFilenameHint = hintMatch[2].trim();
                }

                // Start of a code block
                const blockStart = line.match(codeBlockRegex);
                if (blockStart && !insideBlock) {
                    insideBlock = true;
                    currentLang = blockStart[1] || "txt";
                    currentCode = [];
                    currentFilename = lastFilenameHint; // use last seen filename hint
                    lastFilenameHint = null; // reset after using
                    continue;
                }

                // End of a code block
                if (line === "```" && insideBlock) {
                    insideBlock = false;

                    // Fallback filename inference
                    if (!currentFilename) {
                        if (currentLang === "xml") currentFilename = `View_${Object.keys(files).length + 1}.view.xml`;
                        else if (currentLang === "js" || currentLang === "javascript") currentFilename = `Controller_${Object.keys(files).length + 1}.controller.js`;
                        else if (currentLang === "json") currentFilename = `Data_${Object.keys(files).length + 1}.json`;
                        else if (currentLang === "abap") currentFilename = `Snippet_${Object.keys(files).length + 1}.abap`;
                        else currentFilename = `Snippet_${Object.keys(files).length + 1}.${currentLang}`;
                    }

                    files[currentFilename] = currentCode.join("\n").trim();
                    currentFilename = null;
                    currentLang = null;
                    continue;
                }

                // Collect code lines inside a block
                if (insideBlock) {
                    currentCode.push(lines[i]);
                }
            }

            return files;
        },
        formatForCodeEditor: function (sContent) {
            if (!sContent) return "";

            let codeBlocks = [];

            // --------------------------------------------------------------
            // 1️⃣ Extract fenced code blocks
            // --------------------------------------------------------------
            sContent = sContent.replace(/```(\w+)?\n([\s\S]*?)```/g, (m, lang, code) => {
                const index = codeBlocks.length;
                codeBlocks.push(code);
                return `__CODEBLOCK_${index}__`;
            });

            // --------------------------------------------------------------
            // 2️⃣ Remove any HTML tags
            // --------------------------------------------------------------
            sContent = sContent.replace(/<\/?[^>]+>/g, "");

            // --------------------------------------------------------------
            // 3️⃣ Decode HTML entities
            // --------------------------------------------------------------
            sContent = sContent
                .replace(/&lt;/g, "<")
                .replace(/&gt;/g, ">")
                .replace(/&amp;/g, "&")
                .replace(/&quot;/g, "\"")
                .replace(/&#39;/g, "'");

            // --------------------------------------------------------------
            // 4️⃣ Normalize all line breaks
            // --------------------------------------------------------------
            sContent = sContent.replace(/\r\n/g, "\n");

            // --------------------------------------------------------------
            // 5️⃣ Preserve indentation of Markdown bullets
            // --------------------------------------------------------------
            sContent = sContent.replace(/^(\s*)[-*]\s+(.*)$/gim, (m, space, text) => {
                return `${space}• ${text}`;
            });

            // --------------------------------------------------------------
            // 6️⃣ Numbered list fix → keep indentation
            // --------------------------------------------------------------
            sContent = sContent.replace(/^(\s*)(\d+)\.\s+(.*)$/gim, (m, space, num, text) => {
                return `${space}${num}. ${text}`;
            });

            // --------------------------------------------------------------
            // 7️⃣ Remove bold/italics markers
            // --------------------------------------------------------------
            sContent = sContent
                .replace(/\*\*(.*?)\*\*/g, "$1")
                .replace(/\*(.*?)\*/g, "$1")
                .replace(/__(.*?)__/g, "$1")
                .replace(/_(.*?)_/g, "$1");

            // --------------------------------------------------------------
            // 8️⃣ Add a blank line after each bullet to prevent merging
            // --------------------------------------------------------------
            sContent = sContent.replace(/^\s*•\s+.*$/gim, (line) => {
                return line + "\n";
            });

            // --------------------------------------------------------------
            // 9️⃣ Restore code blocks exactly (no auto formatting)
            // --------------------------------------------------------------
            codeBlocks.forEach((block, idx) => {
                sContent = sContent.replace(`__CODEBLOCK_${idx}__`, block.trim());
            });

            // --------------------------------------------------------------
            // 🔟 Return final clean result
            // --------------------------------------------------------------
            return sContent.trim();
        },

        _formatBotMessage: function (sContent) {
            // Step 1: Extract fenced code blocks
            let codeBlocks = [];
            sContent = sContent.replace(/```(\w+)?\n([\s\S]*?)```/g, function (match, lang, code) {
                const safeCode = code
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;");

                const placeholder = `__CODEBLOCK_${codeBlocks.length}__`;
                codeBlocks.push(
                    `<pre class="code-block"><code class="language-${lang || 'plaintext'}">${safeCode}</code></pre>`
                );
                return placeholder;
            });

            // Step 2: Markdown formatting for everything else
            let sFormatted = sContent
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")  // Bold
                .replace(/\*(.*?)\*/g, "<em>$1</em>")              // Italic
                .replace(/`([^`]+)`/g, "<code>$1</code>")          // Inline code
                .replace(/\n/g, "<br/>");                          // Normal newlines

            // Step 3: Restore code blocks (with raw line breaks preserved)
            codeBlocks.forEach((block, i) => {
                sFormatted = sFormatted.replace(`__CODEBLOCK_${i}__`, block);
            });

            return sFormatted;
        },
        _uploadFileToOpenAI: async function (file) {
            const form = new FormData();
            form.append("file", file);
            form.append("purpose", "assistants");

            const uploadRes = await fetch("https://api.openai.com/v1/files", {
                method: "POST",
                headers: {
                    Authorization: this.API_KEY
                },
                body: form
            });

            if (!uploadRes.ok) {
                const err = await uploadRes.text();
                throw new Error("File upload failed → " + err);
            }

            const json = await uploadRes.json();
            return json.id;   // ✅ return file_id

        },
        onThemeChange: function (oEvent) {
            const selectedTheme = oEvent.getParameter("selectedItem").getKey();
            sap.ui.getCore().applyTheme(selectedTheme);

            // Optional: Save to localStorage for persistence
            localStorage.setItem("selectedTheme", selectedTheme);

            //         // Detect system theme (Windows / Mac / OS-level dark mode)
            // const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

            // // Apply theme initially
            // if (systemDark.matches) {
            //     sap.ui.getCore().applyTheme("sap_fiori_3_dark");
            // } else {
            //     sap.ui.getCore().applyTheme("sap_fiori_3");
            // }

            // // Listen for changes in OS theme (auto sync when user toggles Windows theme)
            // systemDark.addEventListener("change", (e) => {
            //     const newTheme = e.matches ? "sap_fiori_3_dark" : "sap_fiori_3";
            //     sap.ui.getCore().applyTheme(newTheme);
            // });
        },
        decodeCompressedABAP: function (base64String) {

            // 1. Base64 → Byte array
            const binaryString = atob(base64String);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);

            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }

            // 2. GZIP decompress using pako
            const ungzip = pako.ungzip(bytes, { to: 'string' });

            return ungzip; // ABAP source code as string
        },
        onProgramLoad: function () {
            const oModel = this.getOwnerComponent().getModel();
            const that = this;

            oModel.read("/ProgramSource('Z_SO_DISPLAY')", {
                success: function (oData) {

                    const decompressed = that.decodeCompressedABAP(oData.CompressedData);

                    // Show in UI
                    that.byId("codeText").setText(decompressed);

                    console.log("ABAP Code:", decompressed);
                },
                error: function (err) {
                    console.error(err);
                }
            });
        },
        onRadioSelect: function (e) {

            const oModel = this.getView().getModel("local");
            const aRecords = oModel.getProperty("/records");

            const oGlobalModel = this.getOwnerComponent().getModel("global");
            let storedId = localStorage.getItem("selectedRicefId");

            if (!oGlobalModel.getProperty("/currentRicefId") && storedId) {
                oGlobalModel.setProperty("/currentRicefId", storedId);
            }

            aRecords.forEach(p => {
                if (p.ricefId === this.getOwnerComponent().getModel("global").getProperty("/currentRicefId")) {
                    p.app = e.getSource().getSelectedIndex()
                }
            });

            // push changes back into the model
            oModel.setProperty("/records", aRecords);
            oModel.refresh(true);   // 🔥 this triggers table update

        },
        copyPrompt: function () {


            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    this.byId("processTab").getSelectedKey(),
                    "Success"
                );
            });

            if (this.byId("radio").getSelectedIndex() === 1) {
                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        "Prompt",
                        "Success"
                    );
                });
            }

            navigator.clipboard.writeText(this.byId("promptText").getHtmlText());
            const oFT = this.byId("promptText");
            const plainText = oFT.getDomRef().innerText;
            if (!plainText) {
                MessageBox.information("Please Generate Prompt to Copy.");
                return;
            }
            navigator.clipboard.writeText(plainText);
            MessageToast.show("Prompt Copied to Clipboard!");
            this._selectedFile = null;
        },
        onLoadGitHubRepo: async function () {
            const oEditor = this.byId("code");
            oEditor.setType("text");
            oEditor.setValue("(No file selected yet)");
            this.byId("selectedFile").setText("Select a file to preview");
            const repoUrl = this.byId("repoUrlInput").getValue();
            const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);

            if (!match) {
                MessageToast.show("Invalid GitHub repo URL");
                return;
            }

            const owner = match[1];
            const repo = match[2];
            sap.ui.core.BusyIndicator.show(0);
            MessageToast.show("Fetching repository...");

            try {
                const tree = await this._fetchGitHubTree(owner, repo);
                const uiTreeModel = await this._buildGitHubTreeModel(owner, repo, tree);

                this.getView().setModel(new sap.ui.model.json.JSONModel(uiTreeModel));

                MessageToast.show("Repository Loaded Successfully");
                let APP = this.getView().byId("apps");
                let Page = this.getView().byId("treePage");
                APP.to(Page);

                let codeEditor = this.byId("code");
                // Get the control instance
                let oPage = this.getView().byId("treePage");

                // Get the jQuery object wrapping the DOM reference of the page
                let jQPage = oPage.$();

                // Use the jQuery .height() method to get the computed height in pixels
                let iPageHeight = jQPage.height();

                // Log or use the height
                console.log("The page height is: " + iPageHeight + "px");
                let pHeight = 110;
                // debugger
                var h = iPageHeight - pHeight;
                // var w = window.innerWidth - 20;
                codeEditor.setHeight(h + "px");
                // codeEditor.setWidth(w + "px");
                window.addEventListener("resize", () => {
                    let jQPage = oPage.$();
                    codeEditor.setHeight(jQPage.height() - pHeight + "px");
                });
                sap.ui.core.BusyIndicator.hide(0);
            } catch (err) {
                sap.ui.core.BusyIndicator.hide(0);
                console.error(err);
                MessageToast.show("Failed to load repository");
            }
        },
        onOdrCheck: function (e) {


            let view = this.getView();
            view.byId("nav").to(view.byId("odrPage"));
            // this.byId("odrPage").setVisible(true);
        },
        onAtcCheck: function (e) {
            // this.byId("odrPage").setVisible(false);

            let view = this.getView();
            view.byId("nav").to(view.byId("atcPage"));
            // this.byId("atcPage").setVisible(true);
        },
        onPeerReviewCheck: function (e) {
            // Get the control instance
            let oPage = this.getView().byId("nav");
            let jQPage = oPage.$();
            let PDF = this.byId("peerPdf");
            // Use the jQuery .height() method to get the computed height in pixels
            let iPageHeight = jQPage.height();
            // Log or use the height
            console.log("The page height is: " + iPageHeight + "px");
            let pHeight = 200;
            // debugger
            var h = iPageHeight - pHeight;
            // var w = window.innerWidth - 20;
            PDF.setHeight(h + "px");
            // PDF.setWidth(w + "px");
            window.addEventListener("resize", () => {
                let jQPage = oPage.$();
                PDF.setHeight(jQPage.height() - pHeight + "px");
            });

            let view = this.getView();
            view.byId("nav").to(view.byId("peerPage"));
        },
        onProfilerCheck: function (e) {
            let view = this.getView();

            view.byId("nav").to(view.byId("codePage"));
        },
        bindTable: function (Keys, Data, e, table) {

            let Table = this.byId(table);
            Table.removeAllColumns();


            // this.getView().getModel().setProperty("/total", Data.length)
            let Columns = Object.keys(Keys);

            Columns.forEach(v => {
                Table.addColumn(new sap.ui.table.Column({
                    label: Keys[v],
                    template: new sap.m.Text({
                        text: `{${v}}`
                    })
                }))
            })

            let Model = new sap.ui.model.json.JSONModel(Data);
            Table.setModel(Model);
            Table.bindRows("/");
            // e.getSource().setEnabled(false);
            // e.getSource().getParent().getItems()[2].setVisible(true);
        },
        validate: function (param) {
            let e = this.getView().byId(param);
            e.setEnabled(false);
            e.getParent().getItems()[2].setVisible(true);
            this.onValidateAll();
        },
        checkAllMandatoryIconsVisible: function () {
            // IDs of mandatory icons (DB Trigger excluded)
            const aMandatoryIcons = [
                "_IDGenIcon26", // ATC
                "_IDGenIcon28", // Code Profiler
                "_IDGenIcon29", // ODR
                "_IDGenIcon30"  // Peer Review
            ];

            // Check each icon's visibility
            const allVisible = aMandatoryIcons.every(iconId => {
                const icon = this.byId(iconId);
                return icon && icon.getVisible();   // must be true
            });

            return allVisible;
        },
        onValidateAll: function () {
            const ok = this.checkAllMandatoryIconsVisible();

            if (ok) {
                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        this.byId("processTab").getSelectedKey(),
                        "Success"
                    );
                });
            } else {
                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        this.byId("processTab").getSelectedKey(),
                        "Warning"
                    );
                });
            }
        },
        back: function () {
            let APP = this.getView().byId("apps");
            APP.back();
        },

        /**
         * 📌 2. Get GitHub Tree (recursive file list)
         */
        _fetchGitHubTree: async function (owner, repo) {
            const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/main?recursive=1`;

            const res = await fetch(url);
            if (!res.ok) throw new Error("GitHub API failed");

            const json = await res.json();
            return json.tree.filter(item => item.type === "blob" || item.type === "tree");
        },

        /**
         * 📌 3. Build UI5 Tree Format (your original working structure)
         */
        _buildGitHubTreeModel: async function (owner, repo, tree) {

            const root = {
                name: "github-project",
                type: "folder",
                nodes: []
            };

            const structured = {};

            // Build nested object structure
            tree.forEach(item => {
                const parts = item.path.split("/");
                let current = structured;

                parts.forEach((p, idx) => {
                    if (!current[p]) {
                        current[p] = {
                            name: p,
                            type: idx === parts.length - 1 && item.type === "blob" ? "file" : "folder",
                            nodes: {},
                            path: item.path
                        };
                    }
                    current = current[p].nodes;
                });
            });

            // Convert nested object → array
            root.nodes = await this._convertNestedObjectToArray(owner, repo, structured);

            return root;
        },

        /**
         * 📌 4. Convert nodes and load file content
         */
        _convertNestedObjectToArray: async function (owner, repo, obj) {
            const arr = [];

            for (const key in obj) {
                const item = obj[key];

                const newNode = {
                    name: item.name,
                    type: item.type,
                    nodes: await this._convertNestedObjectToArray(owner, repo, item.nodes)
                };

                if (item.type === "file") {
                    newNode.code = await this._downloadGitHubFile(owner, repo, item.path);
                }

                arr.push(newNode);
            }

            return arr;
        },

        /**
         * 📌 5. Download File Content from GitHub (raw)
         */
        _downloadGitHubFile: async function (owner, repo, path) {
            const url = `https://raw.githubusercontent.com/${owner}/${repo}/main/${path}`;
            const res = await fetch(url);

            if (!res.ok) return ""; // Avoid breaking the tree
            return await res.text();
        },

        /**
         * 📌 6. Get all files for validation (your validator uses this)
         */
        _getAllFiles: function (nodes, folder = "") {
            let files = [];

            nodes.forEach(n => {
                if (n.type === "folder") {
                    files = files.concat(this._getAllFiles(n.nodes, n.name));
                } else {
                    files.push({
                        fileName: n.name,
                        folder: folder,
                        code: n.code
                    });
                }
            });

            return files;
        },

        /**
         * 📌 7. Run your validation logic (no changes)
         */
        onValidateCode: async function () {

            const oModel = this.getView().getModel();
            const oDialog = this.byId("validationDialog");
            const oProgress = this.byId("progressBar");
            const oStatusText = this.byId("validationStatusText");
            const oTable = this.byId("resultsTable");

            const files = this._getAllFiles(oModel.getProperty("/nodes"));

            const total = files.length;
            let processed = 0;
            const results = [];

            oProgress.setPercentValue(0);
            oProgress.setDisplayValue("0%");
            oProgress.setState("Information");

            oStatusText.setText(`Found ${total} file(s). Preparing validation...`);
            oTable.setModel(new sap.ui.model.json.JSONModel({ results: [] }));
            oDialog.open();

            for (const file of files) {

                oStatusText.setText(`Validating ${processed + 1} of ${total}: ${file.fileName}`);
                await new Promise(res => setTimeout(res, 150));

                if (CodeValidator.shouldValidate(file.fileName)) {

                    const issues = CodeValidator.validateFile(file.fileName, file.code);

                    if (issues.length === 0) {
                        results.push({
                            fileName: file.fileName,
                            folder: file.folder,
                            criticality: "Success",
                            message: "No issues found"
                        });
                    } else {
                        issues.forEach(issue => {
                            results.push({
                                fileName: file.fileName,
                                folder: file.folder,
                                criticality:
                                    issue.severity === "error" ? "Critical"
                                        : issue.severity === "warn" ? "Warning"
                                            : "Information",
                                line: issue.line || "-",
                                message: issue.message
                            });
                        });
                    }

                } else {
                    results.push({
                        fileName: file.fileName,
                        folder: file.folder,
                        criticality: "Information",
                        message: "File skipped (not a source file)"
                    });
                }

                processed++;
                const percent = Math.round((processed / total) * 100);
                oProgress.setPercentValue(percent);
                oProgress.setDisplayValue(`${percent}%`);

                if (percent === 100) {
                    oProgress.setState("Success");
                    oStatusText.setText(`Validation Completed — ${total} file(s) checked`);
                }

                oTable.getModel().setProperty("/results", results);
            }
        },
        _buildPseudoCodeTree: function (nodes, indent = "") {
            let output = "";

            nodes.forEach(n => {
                const icon = n.type === "folder" ? "📁" : "📄";
                output += `${indent}${icon} ${n.name}\n`;

                if (n.type === "file" && n.code) {
                    output += `${indent}   └─ Lines: ${n.code.split("\n").length}\n`;
                }

                if (n.nodes && n.nodes.length > 0) {
                    output += this._buildPseudoCodeTree(n.nodes, indent + "   ");
                }
            });

            return output;
        },
        onGenerateAllPseudoCode: async function () {

            const nodes = this.getView().getModel().getProperty("/nodes");

            if (!nodes || nodes.length === 0) {
                sap.m.MessageToast.show("Load repository first!");
                return;
            }

            // Extract all files
            const files = this._getAllFiles(nodes);

            let finalOutput = "### 📘 PSEUDO CODE FOR PROJECT FILES ###\n\n";

            // for (const file of files) {
            let file = files[3];
            if (!file.code || file.code.trim().length === 0);
            console.log("Loaded file:", file.fileName, "Size:", file.code ? file.code.length : "NO CODE");
            // return;
            const pseudo = await this._callOpenAIForPseudoAllFiles(file.fileName, file.code);

            finalOutput += `\n\n---\n## 📄 ${file.fileName}\n${pseudo}\n`;
            // }

            // Show a large popup with full result
            sap.m.MessageBox.show(finalOutput.substring(0, 2999), {  // MessageBox limit
                title: "Pseudo Code (All Files)"
            });

            sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                Updater.updateStepStatusByStepName(
                    this.getOwnerComponent(),
                    "Design Update",
                    "Success"
                );
            });

            // OR open in a dialog (I can give you this too)
        },
        onGenerateWholeProjectPseudoCode: async function (action) {
            this.busy();
            const nodes = this.getView().getModel().getProperty("/nodes");
            const files = this._getAllFiles(nodes);

            const fullProjectCode = this._prepareFullProjectCode(files);

            if (action === "unit") {
                const unitTest = await this._callOpenAIUnitTest_WholeProject(fullProjectCode);

                MessageBox.show(unitTest, {
                    title: "CAPM - Test Cases"
                });

                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        "Unit Test",
                        "Success"
                    );
                });

                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        "Code Review",
                        "Success"
                    );
                });
                this.hide();
                return;
            }
            try {
                const pseudo = await this._callOpenAIPseudoCode_WholeProject(fullProjectCode);

                sap.m.MessageBox.show(pseudo, {
                    title: "Pseudo Code (Whole Project)"
                });

                sap.ui.require(["zsdlctool/util/StatusUpdater"], (Updater) => {
                    Updater.updateStepStatusByStepName(
                        this.getOwnerComponent(),
                        "Design Update",
                        "Success"
                    );
                });
                this.hide();
            } catch (err) {
                MessageBox.error("Error While Generating Pseudo Code", {
                    details: err
                });

                this.hide();
            }

            // If you want a big dialog: I can give that too
        },
        _prepareFullProjectCode: function (files) {
            let content = "";

            files.forEach(file => {
                const ext = file.fileName.split(".").pop().toLowerCase();

                // skip binaries
                if (["png", "jpg", "jpeg", "gif", "svg", "ico"].includes(ext)) {
                    return;
                }

                if (!file.code) return;

                content += `
================ FILE: ${file.fileName} ================
${file.code}

`;
            });

            return content;
        },
        _callOpenAIUnitTest_WholeProject: async function (fullProjectCode) {
            const response = await fetch(OPENAI_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": this.API_KEY
                },
                body: JSON.stringify({
                    model: OPENAI_MODEL,  // can handle large context
                    temperature: 0.2,
                    messages: [
                        {
                            role: "system",
                            content: `Generate test cases for this SAP UI5/Fiori application. 
                                        The input contains multiple files combined into one text. 
                                        Provide ONE consolidated list of test cases across UI5, OData, and CAP logic.

                                        Follow this format:
                                        - Test Case ID
                                        - Name
                                        - Description
                                        - Preconditions
                                        - Test Data
                                        - Steps
                                        - Expected Result

                                        Include:
                                        - UI validation tests
                                        - Button click tests
                                        - Routing tests
                                        - Model loading tests
                                        - OData calls tests
                                        - CAP service handler tests
                                        - Error handling tests
                                        - End-to-end flow

                                        Here is the full project code:
                                        ${fullProjectCode}`
                        }
                    ]
                })
            });

            // -------------------------
            // 🔥 CHECK FOR API FAILURE
            // -------------------------
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                this._handleOpenAIError(errorData, response.status);
                return;
            }
            const json = await response.json();

            return json.choices?.[0]?.message?.content || "**No response**";
        },
        _callOpenAIPseudoCode_WholeProject: async function (fullProjectCode) {
            const response = await fetch(OPENAI_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": this.API_KEY
                },
                body: JSON.stringify({
                    model: OPENAI_MODEL,  // can handle large context
                    temperature: 0.2,
                    messages: [
                        {
                            role: "system",
                            content: `You are a pseudo-code generator for SAP Fiori projects.

                                        I am giving you the entire project as ONE combined text block containing:
                                        - SAP UI5 XML Views
                                        - UI5 Controllers (JS)
                                        - manifest.json
                                        - Component.js
                                        - index.html
                                        - i18n text
                                        - CAP CDS files
                                        - service.cds
                                        - annotations.cds
                                        - CAP handlers (.js)
                                        - config files
                                        - or anything else mixed together

                                        The text is unstructured — do NOT treat it as separate files.
                                        Do NOT generate pseudo-code file-by-file.
                                        Do NOT list the files.
                                        Do NOT explain each file.

                                        Your job is to reconstruct the whole project logic and generate ONE single unified pseudo-code description of the entire application.

                                        STRICT OUTPUT FORMAT:

                                        BEGIN APPLICATION

                                        1. App Purpose  
                                        2. Technologies Used (UI5, CAP, Fiori Elements, OData, etc.)  
                                        3. Data Models  
                                        - OData Entities  
                                        - JSON Models  
                                        - CAP CDS Models  
                                        4. UI Structure  
                                        - Main screens/pages  
                                        - Tables, dialogs, forms  
                                        5. Navigation Flow  
                                        - Router navigation (UI5) or FE ListReport → ObjectPage  
                                        6. User Actions / Event Handlers  
                                        - Buttons  
                                        - UI5 controller methods  
                                        - FE actions  
                                        7. Backend Behaviors  
                                        - CAP service handlers  
                                        - Database operations  
                                        - Validations  
                                        8. Business Logic  
                                        9. Error Handling  
                                        10. Application Lifecycle  
                                            - init  
                                            - routing  
                                            - model loading  

                                        END APPLICATION

                                        Do not restate or quote the code.
                                        Do not output markdown, only plain readable pseudo-code.

                                        Here is the complete combined project text:
                                        ${fullProjectCode}`
                        }
                    ]
                })
            });
            // -------------------------
            // 🔥 CHECK FOR API FAILURE
            // -------------------------
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                this._handleOpenAIError(errorData, response.status);
                return;
            }
            const json = await response.json();

            return json.choices?.[0]?.message?.content || "**No response**";
        },
        onNavigateToHome: function () {

            var oHistory = History.getInstance();
            var sPreviousHash = oHistory.getPreviousHash();

            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                var oRouter = this.getOwnerComponent().getRouter();
                oRouter.navTo("Status", {}, true);
            }
        },
        onTRSubmit: function () {
            this.busy();
            setTimeout(() => {
                this.byId("s4ValidBox").setVisible(true);
                this.hide();
            }, 1000)

        },
        dialog: function () {
            if (!this._TRSettingsDialog) {
                sap.ui.core.Fragment.load({
                    name: "zsdlctool.Fragments.TR",
                    controller: this
                }).then(dialog => {
                    this._TRSettingsDialog = dialog;
                    this.getView().addDependent(dialog);

                    this._TRSettingsDialog.open();
                });
            } else {
                this._TRSettingsDialog.open();
            }
        },
        onTRSearch: function (oEvent) {
            const sValue = oEvent.getParameter("value");

            const aFilters = [];

            if (sValue) {
                aFilters.push(
                    new sap.ui.model.Filter({
                        filters: [
                            new sap.ui.model.Filter("strkorr", "Contains", sValue),
                        ],
                        and: false   // OR condition
                    })
                );
            }

            // 🚨 Important for TableSelectDialog
            const oBinding = oEvent.getSource().getBinding("items");
            oBinding.filter(aFilters);
        },
        select: function (e) {
            this.busy();
            let key = e.getParameters().selectedItems[0].getBindingContext().getObject();
            this.byId("trHelp").setValue(key.strkorr);
            let that = this;
            // let path = `/Z_TR_ITM_SRV('${key.trkorr}')"`;
            this.getView().getModel().read('/Z_TR_ITM_SRV', {
                filters: [new sap.ui.model.Filter("trkorr", "Contains", key.trkorr)],
                urlParameters: {
                    "$orderby": "as4pos asc"
                },
                success: function (oData) {
                    let Count = 1;

                    that.TASK = oData.results
                        .map(v => `${v.trkorr}`)
                    that.TASK = [...new Set(that.TASK)];
                    console.log(oData.results)
                    that.byId("s4ValidBox").setVisible(true);
                    that.hide();
                    // let model = new sap.ui.model.json.JSONModel();
                    // model.setData({ header: key, Data: oData.results });
                    // that.getView().setModel(model, "Details");
                    // that.byId('ab').to(that.byId('trDetails'))
                },
                error: function (err) {
                    MessageBox.error("Erroe While Calling OData Z_TR_ITM_SRV", {
                        details: err
                    });
                    that.hide();
                }
            })
        },
        onPreviewPeerReviewPDF: async function () {
            this.byId("pdfContainer").setContent("");  // clear old iframe

            let view = this.getView();
            view.byId("nav").to(view.byId("peerPage"));

            // Generate PDF Blob
            const blob = await this.generatePeerReviewPDF();
            const pdfUrl = URL.createObjectURL(blob);

            // Height calculation
            let oPage = this.getView().byId("nav");
            let jQPage = oPage.$();

            let containerHeight = jQPage.height() - 200;   // Your 200px top part
            if (containerHeight < 300) containerHeight = 300; // min height safety

            // Build iframe HTML with dynamic height
            const iframeHTML = `
    <iframe 
        id="peerIframe"
        src="${pdfUrl}" 
        style="width:100%; height:${containerHeight}px; border:none;">
    </iframe>
`;

            this.byId("pdfContainer").setContent(iframeHTML);

            // On resize → update iframe height
            window.addEventListener("resize", () => {
                let newHeight = oPage.$().height() - 200;
                if (newHeight < 300) newHeight = 300;

                const iframe = document.getElementById("peerIframe");
                if (iframe) {
                    iframe.style.height = `${newHeight}px`;
                }
            });



            return


            // 3) Reference PDF Viewer control
            const oPdfViewer = this.byId("peerPdf");

            // 4) Set source
            oPdfViewer.setSource(pdfUrl);
            // oPdfViewer.setTitle("Peer Review PDF");

            // 5) Load in viewer
            // oPdfViewer.setVisible(true);
            // oPdfViewer.rerender();
        },
        generatePeerReviewPDF: async function () {
            const doc = new jsPDF('l', 'pt', [1200, 650]);//"p", "pt", "a4", true);//"p", "mm", "a4");
            // Title
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("Peer Review Acknowledgement Form", 37, 30);

            // Page 1 Table (from uploaded PDF)
            doc.autoTable({
                startY: 55,
                body: [
                    ["Change Order Number", "88033161"],
                    ["Request Numbers / Tasks", "A4HK902103 - Development related to Workbench \n" + "A4HK902104 - Sub Task"],
                    // `${this.byId("trHelp").getValue()} - Development related to Workbench \n${this.TASK} - Sub Task`],
                    ["Prepared By / Date", "S4ABAP67 / 21-11-2025"],
                    ["Bit Bucket URL", "N/A"],
                    ["Peer Reviewer / Date", "S4ABAP68 / 21-11-2025"],
                    ["Comments", "NA"],
                    ["Code Profiler Report attached", "No"],
                    ["Task Release screenshot attached", "No"],
                    ["ATC Exemption approved", "No"],
                    ["ATC Screenshot attached", "No"],
                    ["Acknowledgement", `I acknowledge that:
                    • The task(s) listed above have been released
                    • The tasks have been scanned through the Code Profiler/ATC (screenshot included)
                    • The objects attached to the request have been checked & reviewed for their Version Management, Reliability, Efficiency, Security & Maintainability.`],
                    ["Peer Reviewer Signature & Date", "S4ABAP68 / 21-11-2025"],
                    // ["Electronic Signature", "Electronically signed by: S4ABAP68\nReason: I am approving this\ndocument\nDate: Nov 21, 2025 11:40:27 EST"]
                ],
                styles: {
                    fontSize: 8,
                    cellWidth: 'wrap'
                },
                columnStyles: {
                    0: { cellWidth: 'auto', fontWeight: "bold" },  // Request
                    1: { cellWidth: 'auto' },  // Owner
                    2: { cellWidth: 'wrap' },  // Long text
                },
                theme: "grid"
                // styles: { fontSize: 10, cellWidth: "wrap" },
                // columnStyles: {
                //     0: { cellWidth: 60 },
                //     1: { cellWidth: 120 }
                // }
            });

            // Acknowledgement Section
            // doc.setFont("helvetica", "bold");
            // doc.text("", 14, doc.lastAutoTable.finalY + 10);

            // doc.setFont("helvetica", "normal");
            // doc.setFontSize(10);
            // doc.text(
            //     ``,
            //     14,
            //     doc.lastAutoTable.finalY + 17
            // );

            // Reviewer Signature
            // doc.autoTable({
            //     startY: doc.lastAutoTable.finalY + 40,
            //     body: [

            //     ],
            //     // styles: { fontSize: 10 }
            //     styles: {
            //         fontSize: 8,
            //         cellWidth: 'wrap'
            //     },
            //     columnStyles: {
            //         0: { cellWidth: 'auto' },  // Request
            //         1: { cellWidth: 'auto' },  // Owner
            //     },
            //     theme: "grid"
            // });


            doc.addPage();
            //             // "ATC , Code Profiler, ODR"
            let Tables = ["atcTable", "_IDGenTable", "findingTable"];

            for (var i = 0; i < Tables.length; i++) {

                let Data = this.byId(Tables[i]).getModel().getData();
                let columns = Object.keys(Data[0]);

                const rows = Data.map(obj => columns.map(col => obj[col]));

                if (i > 1) {
                    doc.addPage();
                }

                doc.setFontSize(14);
                doc.setFont("helvetica", "bold");
                doc.text(i === 0 ? "ATC" : i === 2 ? "Code Profiler" : "ODR", 35, i === 1 ? doc.lastAutoTable.finalY + 25 : 35);
                doc.autoTable({
                    head: [
                        this.byId(Tables[i]).getColumns().map(col => col.getLabel().getText())
                    ],
                    body: rows,


                    startY: i === 1 ? doc.lastAutoTable.finalY + 30 : 45,
                    // styles: {
                    //     overflow: 'linebreak',
                    //     columnWidth: 'wrap',
                    //     overflowColumns: 'linebreak'
                    // },
                    bodyStyles: {
                        font: "msyh",
                        fontSize: 8,
                        overflow: "linebreak"
                    },
                    styles: {
                        overflow: 'linebreak',
                        cellWidth: 'wrap',
                        halign: 'left'
                    },
                    margin: {
                        top: 15
                    },
                    columnStyles: {
                        1: {
                            cellWidth: 140
                        },
                        2: {
                            halign: 'center',
                            cellWidth: 100
                        },
                    },
                    // styles: {
                    //     fontSize: 7,
                    //     overflow: "linebreak",
                    //     valign: "top",
                    //     cellPadding: 2,
                    //     lineColor: [120, 120, 120]
                    // },
                    tableWidth: "wrap",
                    theme: "grid"
                });

                // doc.autoTable({
                //     head: [
                //         this.byId(Tables[i]).getColumns().map(col => col.getLabel().getText())
                //     ],
                //     body: rows,

                //     // ⭐ MAIN WRAP SETTINGS
                //     styles: {
                //         fontSize: 8,
                //         cellWidth: 'wrap',
                //         overflow: 'linebreak',     // <— text wraps into multiple lines
                //         valign: 'top',
                //         whiteSpace: 'pre-line'
                //     },

                //     theme: "grid",
                //     startY: i > 0 ? doc.lastAutoTable.finalY + 10 : 25,
                // });
            }


            await new Promise(resolve => setTimeout(resolve, 100));

            // doc.save("PeerReview_FirstPage.pdf");
            return doc.output("blob");

        },
        capmPeerReview: function () {
            const doc = new jsPDF("p", "mm", "a4");
            // Title
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("CAPM Peer Review Acknowledgement Form", 14, 15);

            // Page 1 Table (from uploaded PDF)
            doc.autoTable({
                startY: 25,
                body: [
                    ["Change Order Number", ""],
                    ["Project Name", `$Development related to Workbench`],
                    ["Bit Bucket URL", "N/A"],
                    ["Developer", "Jaya Prakash"],
                    ["Assigned Date", "NA"],
                    ["Reviewer", "No"],
                    ["TReview Date", "No"],
                    ["Signatured", "No"],
                    ["Acknowledgement", `I acknowledge that:
                    • The task(s) listed above have been released
                    • The tasks have been scanned through the Code Profiler/ATC (screenshot included)
                    • The objects attached to the request have been checked & reviewed for their Version Management, Reliability, Efficiency, Security & Maintainability.`],
                ],
                styles: {
                    fontSize: 8,
                    cellWidth: 'wrap'
                },
                columnStyles: {
                    0: { cellWidth: 'auto', fontWeight: "bold" },  // Request
                    1: { cellWidth: 'auto' },  // Owner
                    2: { cellWidth: 'wrap' },  // Long text
                },
                theme: "grid"
                // styles: { fontSize: 10, cellWidth: "wrap" },
                // columnStyles: {
                //     0: { cellWidth: 60 },
                //     1: { cellWidth: 120 }
                // }



            });



            if (!this._CAPDialog) {
                this._CAPDialog = new sap.m.Dialog({
                    id: this.createId("CAPDialog"),
                    title: "CAPM Peer Review Form",
                    stretch: true,
                    content: new sap.ui.core.HTML({
                        id: this.createId("capmPeer"),   // ID created only once
                        content: "<div id='capmPeerContainer'></div>"
                    }),
                    beginButton: new sap.m.Button({
                        text: "CLOSE",
                        press: () => this._CAPDialog.close(),
                    }).addStyleClass("redbtn")
                });
            }

            this._CAPDialog.open();

            // ---- NOW BUILD THE IFRAME ----

            const blob = doc.output("blob");
            const pdfUrl = URL.createObjectURL(blob) + "#t=" + Date.now();

            setTimeout(() => {
                let dlg = sap.ui.getCore().byId(this.createId("CAPDialog"));
                let dlgHeight = dlg.$().height();
                let containerHeight = dlgHeight - 5;
                if (containerHeight < 300) containerHeight = 300;

                const iframeHTML = `
            <iframe 
                id="capmPeerIframe"
                src="${pdfUrl}"
                style="width:100%; height:${containerHeight}px; border:none;">
            </iframe>
        `;

                document.getElementById("capmPeerContainer").innerHTML = iframeHTML;

            }, 150);



        },
        onGeneratePseudoCode: async function () {
            let prom = this.byId("pseudo").getValue();

            if (!prom) {
                MessageBox.error("Please Enter Code to generate Pseudo Code.");
                return;
            }


            this.busy();


            /** ✅ 2️⃣ BUILD MESSAGE PAYLOAD **/
            let chatContent = [];
            let Prompt = `Based on the following ABAP code, generate clean and structured pseudo code.

The pseudo code must follow this exact format:

BEGIN PROGRAM

1. High-level step 1 description

2. High-level step 2 description, including:
   - bullet point details
   - important variables
   - database tables

3. Include selection screen details:
   - list each parameter
   - list each select-option

4. Describe main logic using numbered steps:
   a. Sub-steps in loops
   b. What is selected from tables
   c. How data is appended or processed

5. Describe ALV or output logic:
   - When ALV is shown
   - When message is shown

END PROGRAM

Avoid technical keywords.
Focus on explaining the logic as plain-language steps.

Here is the ABAP code: ${prom}`



            chatContent.push({ type: "text", text: Prompt });



            /** ✅ 3️⃣ STREAM CHAT RESPONSE **/
            try {
                const res = await fetch(OPENAI_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": this.API_KEY
                    },
                    body: JSON.stringify({
                        model: OPENAI_MODEL,          // ✅ "gpt-5" / "gpt-4.1-mini" / etc
                        stream: true,
                        messages: [
                            {
                                role: "user",
                                content: chatContent
                            }
                        ]
                    })
                });
                // -------------------------
                // 🔥 CHECK FOR API FAILURE
                // -------------------------
                if (!res.ok) {
                    const errorData = await res.json().catch(() => ({}));
                    this._handleOpenAIError(errorData, res.status);
                    return;
                }
                const reader = res.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "", raw = "";

                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const frames = buffer.split("\n\n");
                    buffer = frames.pop() || "";

                    for (const frame of frames) {
                        const dataLine = frame.split("\n").find(l => l.startsWith("data:"));
                        if (!dataLine) continue;

                        const payloadStr = dataLine.replace(/^data:\s*/, "").trim();
                        if (!payloadStr) continue;

                        if (payloadStr === "[DONE]") {
                            this.byId("pseudoAccept").setEnabled(true);
                            // this.byId("pscodeText").setValue(this.formatForCodeEditor(raw));
                            // this.byId("copyPrompt").setEnabled(true);
                            // this.isLoading = false;
                            // this.byId("sendButton").setEnabled(true);
                        }

                        try {
                            const evt = JSON.parse(payloadStr);
                            const delta = evt?.choices?.[0]?.delta?.content;
                            if (delta) {
                                raw += delta;
                                let rawResponse = raw;   // Text from AI
                                let formatted = this.formatForCodeEditor(rawResponse);
                                this.hide();
                                this.byId("pscodeText").setValue(formatted);

                            }
                        } catch (err) {
                            console.error("JSON parse error:", err);
                        }
                    }
                }
            } catch (err) {
                sap.ui.core.BusyIndicator.hide(0);
                this._handleError(err);
            }
        },
        captureDefaultState: function (root) {
            const snapshot = {};

            const recursive = (ctrl) => {
                if (!ctrl || !ctrl.getId || !ctrl.getMetadata) return;

                const id = ctrl.getId();
                const type = ctrl.getMetadata().getName();

                snapshot[id] = {
                    visible: ctrl.getVisible ? ctrl.getVisible() : undefined,
                    value: ctrl.getValue ? ctrl.getValue() : undefined,
                    selectedKey: ctrl.getSelectedKey ? ctrl.getSelectedKey() : undefined,
                    selectedIndex: ctrl.getSelectedIndex ? ctrl.getSelectedIndex() : undefined,
                    html: ctrl.getHtmlText ? ctrl.getHtmlText() : undefined,
                    text: ctrl.getText ? ctrl.getText() : undefined
                };

                // ---- Children Aggregations ----

                // Items (List, Select, ComboBox, IconTabBar, others)
                if (ctrl.getItems) {
                    const items = ctrl.getItems();
                    if (Array.isArray(items)) items.forEach(recursive);
                }

                // Content (Panel, Dialog, VBox, HBox, HTML, etc.)
                if (ctrl.getContent) {
                    const c = ctrl.getContent();
                    if (Array.isArray(c)) c.forEach(recursive);
                    else if (c) recursive(c);
                }

                // Pages (NavContainer, SplitApp)
                if (ctrl.getPages) {
                    const pages = ctrl.getPages();
                    if (Array.isArray(pages)) pages.forEach(recursive);
                }

                // Cells (Tables)
                if (ctrl.getCells) {
                    const cells = ctrl.getCells();
                    if (Array.isArray(cells)) cells.forEach(recursive);
                }

                // Forms (SimpleForm)
                if (ctrl.getFormContainers) {
                    ctrl.getFormContainers().forEach(fc => {
                        fc.getFormElements().forEach(fe => {
                            fe.getFields().forEach(recursive);
                        });
                    });
                }

                // Table rows — SAFE PATCH
                if (ctrl.getRows) {
                    const rows = ctrl.getRows();
                    if (Array.isArray(rows)) rows.forEach(recursive);
                    else if (rows && typeof rows === "object") Object.values(rows).forEach(recursive);
                }

                // SidePanel main content
                if (ctrl.getMainContent) {
                    const mc = ctrl.getMainContent();
                    if (Array.isArray(mc)) mc.forEach(recursive);
                    else if (mc) recursive(mc);
                }
            };

            recursive(root);
            return snapshot;
        },
        resetToDefaultState: function () {
            const defaults = this._defaultState;
            const root = this.getView();

            const recursive = (ctrl) => {
                if (!ctrl || !ctrl.getId || !ctrl.getMetadata) return;

                const id = ctrl.getId();
                const def = defaults[id];

                if (def) {
                    // Restore visibility
                    if (ctrl.setVisible && def.visible !== undefined) {
                        ctrl.setVisible(def.visible);
                    }

                    // Restore value (TextArea, Input)
                    if (ctrl.setValue && def.value !== undefined) {
                        ctrl.setValue(def.value);
                    }

                    // Restore selectedKey (Select / ComboBox)
                    if (ctrl.setSelectedKey && def.selectedKey !== undefined) {
                        ctrl.setSelectedKey(def.selectedKey);
                    }

                    // Restore selectedIndex (RadioButtonGroup)
                    if (ctrl.setSelectedIndex && def.selectedIndex !== undefined) {
                        ctrl.setSelectedIndex(def.selectedIndex);
                    }

                    // Restore HTML content
                    if (ctrl.setHtmlText && def.html !== undefined) {
                        ctrl.setHtmlText(def.html);
                    }

                    // Restore text
                    if (ctrl.setText && def.text !== undefined) {
                        ctrl.setText(def.text);
                    }

                    // Special handling for CodeEditor
                    if (ctrl.getMetadata().getName() === "sap.ui.codeeditor.CodeEditor") {
                        ctrl.setValue(""); // XML default = empty
                    }

                    // PDF Viewer reset
                    if (ctrl.getMetadata().getName() === "sap.m.PDFViewer") {
                        ctrl.setSource(null);
                        ctrl.setVisible(def.visible);
                    }

                    // HTML control reset
                    if (ctrl.getMetadata().getName() === "sap.ui.core.HTML") {
                        ctrl.setContent("");
                    }

                    // Lists reset
                    if (ctrl.getMetadata().getName() === "sap.m.List") {
                        ctrl.removeAllItems();
                        ctrl.setVisible(def.visible);
                    }
                }

                // ---- Recursion into child aggregations ----

                // Items
                if (ctrl.getItems) {
                    const items = ctrl.getItems();
                    if (Array.isArray(items)) items.forEach(recursive);
                }

                // Content
                if (ctrl.getContent) {
                    const c = ctrl.getContent();
                    if (Array.isArray(c)) c.forEach(recursive);
                    else if (c) recursive(c);
                }

                // Pages
                if (ctrl.getPages) {
                    const pages = ctrl.getPages();
                    if (Array.isArray(pages)) pages.forEach(recursive);
                }

                // Cells
                if (ctrl.getCells) {
                    const cells = ctrl.getCells();
                    if (Array.isArray(cells)) cells.forEach(recursive);
                }

                // Form elements
                if (ctrl.getFormContainers) {
                    ctrl.getFormContainers().forEach(fc => {
                        fc.getFormElements().forEach(fe => {
                            fe.getFields().forEach(recursive);
                        });
                    });
                }

                // Table rows — SAFE PATCH
                if (ctrl.getRows) {
                    const rows = ctrl.getRows();
                    if (Array.isArray(rows)) rows.forEach(recursive);
                    else if (rows && typeof rows === "object") Object.values(rows).forEach(recursive);
                }

                // SidePanel Content
                if (ctrl.getMainContent) {
                    const mc = ctrl.getMainContent();
                    if (Array.isArray(mc)) mc.forEach(recursive);
                    else if (mc) recursive(mc);
                }
            };

            recursive(root);

            sap.m.MessageToast.show("✔ Page restored to default XML state");
        }
    });
});
