sap.ui.define([
    "sap/ui/base/Object"
], function (BaseObject) {
    "use strict";

    /**
     * ClaudeService - Service for Claude API integration
     * 
     * Usage in controller:
     * 1. Add to sap.ui.define: "zsdlctool/service/ClaudeService"
     * 2. Initialize: this._claudeService = new ClaudeService();
     * 3. Set API key: this._claudeService.setApiKey("sk-ant-api03-...");
     * 4. Call methods: this._claudeService.generatePromptFromFDS({...});
     */
    return BaseObject.extend("zsdlctool.service.ClaudeService", {

        // Claude API Configuration
        _apiKey: "",
        _baseUrl: "https://api.anthropic.com/v1/messages",
        _model: "claude-sonnet-4-20250514",
        _anthropicVersion: "2023-06-01",

        /**
         * Constructor - loads API key from localStorage if available
         */
        constructor: function () {
            this._apiKey = localStorage.getItem("CLAUDE_API_KEY") || "";
        },

        /**
         * Set API Key
         * @param {string} sApiKey - Claude API key (starts with sk-ant-)
         */
        setApiKey: function (sApiKey) {
            this._apiKey = sApiKey;
            localStorage.setItem("CLAUDE_API_KEY", sApiKey);
        },

        /**
         * Get API Key
         * @returns {string} API key
         */
        getApiKey: function () {
            return this._apiKey;
        },

        /**
         * Check if API is configured
         * @returns {boolean} true if API key exists and is valid format
         */
        isConfigured: function () {
            return !!this._apiKey && this._apiKey.startsWith("sk-");
        },

        /**
         * Set model to use
         * @param {string} sModel - Model name (e.g., "claude-sonnet-4-20250514")
         */
        setModel: function (sModel) {
            this._model = sModel;
        },

        /**
         * Read file as Base64
         * @param {File} oFile - File object
         * @returns {Promise<string>} Base64 encoded string (without data URL prefix)
         */
        readFileAsBase64: function (oFile) {
            return new Promise(function (resolve, reject) {
                var reader = new FileReader();
                reader.onload = function (e) {
                    // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
                    var base64 = e.target.result.split(",")[1];
                    resolve(base64);
                };
                reader.onerror = function () {
                    reject(new Error("Failed to read file as base64"));
                };
                reader.readAsDataURL(oFile);
            });
        },

        /**
         * Read file as Text
         * @param {File} oFile - File object
         * @returns {Promise<string>} Text content
         */
        readFileAsText: function (oFile) {
            return new Promise(function (resolve, reject) {
                var reader = new FileReader();
                reader.onload = function (e) {
                    resolve(e.target.result);
                };
                reader.onerror = function () {
                    reject(new Error("Failed to read file as text"));
                };
                reader.readAsText(oFile);
            });
        },

        /**
         * Get media type from file
         * @param {File} oFile - File object
         * @returns {string} Media type (MIME type)
         */
        getMediaType: function (oFile) {
            var sExtension = oFile.name.split(".").pop().toLowerCase();
            var mMediaTypes = {
                "pdf": "application/pdf",
                "jpg": "image/jpeg",
                "jpeg": "image/jpeg",
                "png": "image/png",
                "gif": "image/gif",
                "webp": "image/webp",
                "txt": "text/plain",
                "doc": "application/msword",
                "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            };
            return mMediaTypes[sExtension] || oFile.type || "application/octet-stream";
        },

        /**
         * Check if file is PDF
         * @param {File} oFile - File object
         * @returns {boolean} true if PDF
         */
        isPdfFile: function (oFile) {
            return this.getMediaType(oFile) === "application/pdf";
        },

        /**
         * Check if file is an image
         * @param {File} oFile - File object
         * @returns {boolean} true if image
         */
        isImageFile: function (oFile) {
            var sMediaType = this.getMediaType(oFile);
            return sMediaType.startsWith("image/");
        },

        /**
         * Stream chat completion from Claude API
         * @param {Object} oParams - Parameters
         * @param {Array} oParams.messages - Messages array [{role: "user", content: "..."}]
         * @param {string} [oParams.systemPrompt] - System prompt
         * @param {number} [oParams.maxTokens=4096] - Max tokens to generate
         * @param {Function} [oParams.onDelta] - Callback for each streaming chunk: function(delta, accumulated)
         * @param {Function} [oParams.onDone] - Callback when complete: function(fullResponse)
         * @param {Function} [oParams.onError] - Callback for errors: function(error)
         * @returns {Promise<string>} Full response text
         */
        streamChatCompletion: function (oParams) {
            var that = this;
            var messages = oParams.messages;
            var systemPrompt = oParams.systemPrompt;
            var maxTokens = oParams.maxTokens || 4096;
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            if (!this._apiKey) {
                var error = new Error("Claude API key not configured. Please set your API key first.");
                if (onError) onError(error);
                return Promise.reject(error);
            }

            var oBody = {
                model: this._model,
                max_tokens: maxTokens,
                stream: true,
                messages: messages
            };

            if (systemPrompt) {
                oBody.system = systemPrompt;
            }

            return fetch(this._baseUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": this._apiKey,
                    "anthropic-version": this._anthropicVersion,
                    "anthropic-dangerous-direct-browser-access": "true"
                },
                body: JSON.stringify(oBody)
            }).then(function (response) {
                if (!response.ok) {
                    return response.text().then(function (errorText) {
                        var errorMsg = "Claude API request failed: " + response.status;
                        try {
                            var errorJson = JSON.parse(errorText);
                            if (errorJson.error && errorJson.error.message) {
                                errorMsg = errorJson.error.message;
                            }
                        } catch (e) {
                            errorMsg += " - " + errorText;
                        }
                        throw new Error(errorMsg);
                    });
                }

                var reader = response.body.getReader();
                var decoder = new TextDecoder();
                var buffer = "";
                var fullResponse = "";

                function processStream() {
                    return reader.read().then(function (result) {
                        if (result.done) {
                            if (fullResponse && onDone) {
                                onDone(fullResponse);
                            }
                            return fullResponse;
                        }

                        buffer += decoder.decode(result.value, { stream: true });
                        var lines = buffer.split("\n");
                        buffer = lines.pop() || "";

                        lines.forEach(function (line) {
                            if (!line.startsWith("data: ")) return;

                            var dataStr = line.slice(6).trim();
                            if (!dataStr || dataStr === "[DONE]") return;

                            try {
                                var payload = JSON.parse(dataStr);

                                // Handle content delta
                                if (payload.type === "content_block_delta") {
                                    var delta = payload.delta && payload.delta.text;
                                    if (delta) {
                                        fullResponse += delta;
                                        if (onDelta) {
                                            onDelta(delta, fullResponse);
                                        }
                                    }
                                }

                                // Handle message stop
                                if (payload.type === "message_stop") {
                                    if (onDone) {
                                        onDone(fullResponse);
                                    }
                                }

                                // Handle error
                                if (payload.type === "error") {
                                    var errMsg = (payload.error && payload.error.message) || "Stream error";
                                    throw new Error(errMsg);
                                }
                            } catch (parseError) {
                                if (parseError.message && parseError.message.includes("Stream error")) {
                                    throw parseError;
                                }
                                // Ignore JSON parse errors for incomplete chunks
                            }
                        });

                        return processStream();
                    });
                }

                return processStream();
            }).catch(function (error) {
                if (onError) {
                    onError(error);
                }
                throw error;
            });
        },

        /**
         * Non-streaming chat completion from Claude API
         * @param {Object} oParams - Parameters
         * @param {Array} oParams.messages - Messages array
         * @param {string} [oParams.systemPrompt] - System prompt
         * @param {number} [oParams.maxTokens=4096] - Max tokens
         * @returns {Promise<string>} Response text
         */
        chatCompletion: function (oParams) {
            var that = this;
            var messages = oParams.messages;
            var systemPrompt = oParams.systemPrompt;
            var maxTokens = oParams.maxTokens || 4096;

            if (!this._apiKey) {
                return Promise.reject(new Error("Claude API key not configured."));
            }

            var oBody = {
                model: this._model,
                max_tokens: maxTokens,
                messages: messages
            };

            if (systemPrompt) {
                oBody.system = systemPrompt;
            }

            return fetch(this._baseUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": this._apiKey,
                    "anthropic-version": this._anthropicVersion,
                    "anthropic-dangerous-direct-browser-access": "true"
                },
                body: JSON.stringify(oBody)
            }).then(function (response) {
                if (!response.ok) {
                    return response.text().then(function (errorText) {
                        var errorMsg = "Claude API request failed: " + response.status;
                        try {
                            var errorJson = JSON.parse(errorText);
                            if (errorJson.error && errorJson.error.message) {
                                errorMsg = errorJson.error.message;
                            }
                        } catch (e) {
                            errorMsg += " - " + errorText;
                        }
                        throw new Error(errorMsg);
                    });
                }
                return response.json();
            }).then(function (data) {
                // Extract text from response
                var text = "";
                if (data.content && Array.isArray(data.content)) {
                    data.content.forEach(function (block) {
                        if (block.type === "text") {
                            text += block.text;
                        }
                    });
                }
                return text;
            });
        },

        /**
         * Generate prompt from FDS document (PDF supported with base64)
         * @param {Object} oParams - Parameters
         * @param {File} oParams.file - FDS document file
         * @param {string} oParams.systemType - "S4" or "CAPM"
         * @param {string} [oParams.enhancementNotes] - Additional requirements
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Generated prompt
         */
        generatePromptFromFDS: function (oParams) {
            var that = this;
            var oFile = oParams.file;
            var sSystemType = oParams.systemType;
            var sEnhancementNotes = oParams.enhancementNotes || "";
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sSystemPrompt = "You are an expert SAP ABAP developer and architect. " +
                "Analyze the provided Functional Design Specification (FDS) document and generate a detailed, actionable prompt " +
                "that can be used to create the SAP program. The prompt should include:\n" +
                "- Clear program requirements and objectives\n" +
                "- Data structures and internal tables needed\n" +
                "- Selection screen parameters (if applicable)\n" +
                "- Database tables to be used\n" +
                "- Output specifications and format\n" +
                "- Business logic requirements\n" +
                "- Error handling considerations\n\n" +
                "Generate ONLY the prompt without explanations or commentary. " +
                "The prompt should be ready to use for code generation.";

            var sTextInstruction = "Generate a comprehensive prompt to create a SAP " +
                (sSystemType === "S4" ? "S/4HANA ABAP" : "CAP/Fiori") +
                " application based on this Design Document.";

            if (sEnhancementNotes) {
                sTextInstruction += "\n\nAdditional Requirements:\n" + sEnhancementNotes;
            }

            var sMediaType = this.getMediaType(oFile);
            var bIsPdf = this.isPdfFile(oFile);

            // For PDF files, use base64 document format
            if (bIsPdf) {
                return this.readFileAsBase64(oFile).then(function (base64Data) {
                    var messageContent = [
                        {
                            type: "document",
                            source: {
                                type: "base64",
                                media_type: sMediaType,
                                data: base64Data
                            }
                        },
                        {
                            type: "text",
                            text: sTextInstruction
                        }
                    ];

                    return that.streamChatCompletion({
                        messages: [{ role: "user", content: messageContent }],
                        systemPrompt: sSystemPrompt,
                        onDelta: onDelta,
                        onDone: onDone,
                        onError: onError
                    });
                });
            } else {
                // For text/doc files, read as text
                return this.readFileAsText(oFile).then(function (textContent) {
                    var prompt = sTextInstruction + "\n\n**Document Content:**\n" + textContent;

                    return that.streamChatCompletion({
                        messages: [{ role: "user", content: prompt }],
                        systemPrompt: sSystemPrompt,
                        onDelta: onDelta,
                        onDone: onDone,
                        onError: onError
                    });
                });
            }
        },

        /**
         * Generate code from prompt
         * @param {Object} oParams - Parameters
         * @param {string} oParams.prompt - Code generation prompt
         * @param {string} [oParams.systemType="S4"] - "S4" or "CAPM"
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Generated code
         */
        generateCode: function (oParams) {
            var sPrompt = oParams.prompt;
            var sSystemType = oParams.systemType || "S4";
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sSystemPrompt;
            if (sSystemType === "S4") {
                sSystemPrompt = "You are an expert SAP S/4HANA ABAP developer. " +
                    "Generate clean, well-documented ABAP code following SAP best practices and naming conventions. " +
                    "Include proper error handling, comments, and follow the ABAP clean code guidelines. " +
                    "Use modern ABAP syntax where applicable.";
            } else {
                sSystemPrompt = "You are an expert SAP CAP (Cloud Application Programming) and Fiori developer. " +
                    "Generate clean TypeScript/JavaScript code using SAP CAP framework best practices. " +
                    "Include proper annotations, error handling, and follow SAP Fiori design guidelines.";
            }

            return this.streamChatCompletion({
                messages: [{ role: "user", content: sPrompt }],
                systemPrompt: sSystemPrompt,
                onDelta: onDelta,
                onDone: onDone,
                onError: onError
            });
        },

        /**
         * Analyze code for review
         * @param {Object} oParams - Parameters
         * @param {string} oParams.code - Code to analyze
         * @param {string} [oParams.systemType="S4"] - "S4" or "CAPM"
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Review results
         */
        analyzeCode: function (oParams) {
            var sCode = oParams.code;
            var sSystemType = oParams.systemType || "S4";
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sLanguage = sSystemType === "S4" ? "ABAP" : "JavaScript/TypeScript";

            var sPrompt = "Please review the following " + sLanguage + " code and provide a comprehensive analysis:\n\n" +
                "```\n" + sCode + "\n```\n\n" +
                "Analyze for:\n" +
                "1. **Code Quality & Best Practices** - Adherence to SAP coding standards\n" +
                "2. **Security Vulnerabilities** - SQL injection, authorization checks, etc.\n" +
                "3. **Performance Issues** - Database access patterns, loop optimization\n" +
                "4. **Error Handling** - Exception handling, return codes\n" +
                "5. **Documentation & Readability** - Comments, naming conventions\n" +
                "6. **Suggestions for Improvement** - Specific recommendations\n\n" +
                "Format your response with clear sections and severity indicators (High/Medium/Low) for issues found.";

            return this.streamChatCompletion({
                messages: [{ role: "user", content: sPrompt }],
                onDelta: onDelta,
                onDone: onDone,
                onError: onError
            });
        },

        /**
         * Generate unit test cases
         * @param {Object} oParams - Parameters
         * @param {string} oParams.code - Code to test
         * @param {string} [oParams.systemType="S4"] - "S4" or "CAPM"
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Test cases
         */
        generateTestCases: function (oParams) {
            var sCode = oParams.code;
            var sSystemType = oParams.systemType || "S4";
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sLanguage = sSystemType === "S4" ? "ABAP" : "CAP/JavaScript";
            var sTestFramework = sSystemType === "S4" ? "ABAP Unit" : "Jest/Mocha";

            var sPrompt = "Analyze the following " + sLanguage + " code and generate comprehensive unit test cases using " + sTestFramework + ":\n\n" +
                "```\n" + sCode + "\n```\n\n" +
                "Please provide:\n" +
                "1. **Test Case Descriptions** - What each test validates\n" +
                "2. **Test Data Setup** - Sample data for testing\n" +
                "3. **Expected Results** - Expected outcomes for each scenario\n" +
                "4. **Edge Cases** - Boundary conditions and error scenarios\n" +
                "5. **Sample Test Code** - Ready-to-use test implementations\n\n" +
                "Ensure tests cover positive scenarios, negative scenarios, and edge cases.";

            return this.streamChatCompletion({
                messages: [{ role: "user", content: sPrompt }],
                onDelta: onDelta,
                onDone: onDone,
                onError: onError
            });
        },

        /**
         * Generate pseudo code / design document from code
         * @param {Object} oParams - Parameters
         * @param {string} oParams.code - Source code
         * @param {string} [oParams.type="design"] - "design" or "unit"
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Pseudo code or test cases
         */
        generatePseudoCode: function (oParams) {
            var sCode = oParams.code;
            var sType = oParams.type || "design";
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sPrompt;
            if (sType === "unit") {
                sPrompt = "Analyze this code and generate comprehensive unit test cases:\n\n" + sCode +
                    "\n\nProvide test descriptions, test data, expected results, and sample test code.";
            } else {
                sPrompt = "Analyze this code and generate a detailed pseudo code / design document:\n\n" + sCode +
                    "\n\nInclude:\n" +
                    "1. High-level overview\n" +
                    "2. Component breakdown\n" +
                    "3. Data flow description\n" +
                    "4. Key algorithms in pseudo code\n" +
                    "5. Integration points";
            }

            return this.streamChatCompletion({
                messages: [{ role: "user", content: sPrompt }],
                onDelta: onDelta,
                onDone: onDone,
                onError: onError
            });
        },

        /**
         * Send a simple message and get response (with streaming)
         * @param {Object} oParams - Parameters
         * @param {string} oParams.message - User message
         * @param {string} [oParams.systemPrompt] - System prompt
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Response
         */
        sendMessage: function (oParams) {
            var sMessage = oParams.message;
            var sSystemPrompt = oParams.systemPrompt;
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            return this.streamChatCompletion({
                messages: [{ role: "user", content: sMessage }],
                systemPrompt: sSystemPrompt,
                onDelta: onDelta,
                onDone: onDone,
                onError: onError
            });
        },

        /**
         * Send message with PDF attachment
         * @param {Object} oParams - Parameters
         * @param {string} oParams.message - User message/instruction
         * @param {File} oParams.file - PDF file
         * @param {string} [oParams.systemPrompt] - System prompt
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Response
         */
        sendMessageWithPDF: function (oParams) {
            var that = this;
            var sMessage = oParams.message;
            var oFile = oParams.file;
            var sSystemPrompt = oParams.systemPrompt;
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sMediaType = this.getMediaType(oFile);

            return this.readFileAsBase64(oFile).then(function (base64Data) {
                var messageContent = [
                    {
                        type: "document",
                        source: {
                            type: "base64",
                            media_type: sMediaType,
                            data: base64Data
                        }
                    },
                    {
                        type: "text",
                        text: sMessage
                    }
                ];

                return that.streamChatCompletion({
                    messages: [{ role: "user", content: messageContent }],
                    systemPrompt: sSystemPrompt,
                    onDelta: onDelta,
                    onDone: onDone,
                    onError: onError
                });
            });
        },

        /**
         * Send message with image attachment
         * @param {Object} oParams - Parameters
         * @param {string} oParams.message - User message/instruction
         * @param {File} oParams.file - Image file (jpg, png, gif, webp)
         * @param {string} [oParams.systemPrompt] - System prompt
         * @param {Function} [oParams.onDelta] - Streaming callback
         * @param {Function} [oParams.onDone] - Completion callback
         * @param {Function} [oParams.onError] - Error callback
         * @returns {Promise<string>} Response
         */
        sendMessageWithImage: function (oParams) {
            var that = this;
            var sMessage = oParams.message;
            var oFile = oParams.file;
            var sSystemPrompt = oParams.systemPrompt;
            var onDelta = oParams.onDelta;
            var onDone = oParams.onDone;
            var onError = oParams.onError;

            var sMediaType = this.getMediaType(oFile);

            return this.readFileAsBase64(oFile).then(function (base64Data) {
                var messageContent = [
                    {
                        type: "image",
                        source: {
                            type: "base64",
                            media_type: sMediaType,
                            data: base64Data
                        }
                    },
                    {
                        type: "text",
                        text: sMessage
                    }
                ];

                return that.streamChatCompletion({
                    messages: [{ role: "user", content: messageContent }],
                    systemPrompt: sSystemPrompt,
                    onDelta: onDelta,
                    onDone: onDone,
                    onError: onError
                });
            });
        }
    });
});
