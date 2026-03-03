sap.ui.define([], function () {
  "use strict";

  // --- Simple helpers ---
  const re = {
    evalCall: /\beval\s*\(/,
    funcCtor: /\bnew\s+Function\s*\(/,
    setTimeoutString: /set(?:Time|Interval)\s*\(\s*["'`]/,
    jquerySap: /\bjQuery\.sap\./,
    sapCommons: /\bsap\.ui\.commons\./,
    syncXHR: /XMLHttpRequest\s*\([^)]*\)|\.open\s*$begin:math:text$[^,]+,[^,]+,\\s*false\\s*$end:math:text$/i,
    htmlDanger: /<\s*script\b|on\w+=|innerHTML\s*=/i,
    consoleLog: /\bconsole\.(?:log|debug)\s*\(/,
    odataV2: /\bsap\.ui\.model\.odata\.v2\.ODataModel\b/,
    longLine: /^.{161,}$/
  };

  function lines(text) { return text.split(/\r?\n/); }

  // Remove JS comments and string literals to avoid false positives
  function stripCommentsAndStrings(src) {
    let out = "";
    let i = 0, n = src.length;
    let inSL = false, inML = false, inSQ = false, inDQ = false, inTQ = false, esc = false;
    while (i < n) {
      const c = src[i], c2 = src[i+1];

      // handle escapes inside strings
      if ((inSQ || inDQ || inTQ) && !esc && c === "\\") { out += " "; esc = true; i++; continue; }
      if (esc) { out += " "; esc = false; i++; continue; }

      // string toggles
      if (!inSL && !inML && !inSQ && !inDQ && !inTQ && c === "'" ) { inSQ = true; out += " "; i++; continue; }
      if ( inSQ && c === "'" ) { inSQ = false; out += " "; i++; continue; }

      if (!inSL && !inML && !inSQ && !inDQ && !inTQ && c === '"' ) { inDQ = true; out += " "; i++; continue; }
      if ( inDQ && c === '"' ) { inDQ = false; out += " "; i++; continue; }

      if (!inSL && !inML && !inSQ && !inDQ && !inTQ && c === "`" ) { inTQ = true; out += " "; i++; continue; }
      if ( inTQ && c === "`" ) { inTQ = false; out += " "; i++; continue; }

      // comments
      if (!inSQ && !inDQ && !inTQ && !inSL && !inML && c === "/" && c2 === "/") { inSL = true; out += "  "; i += 2; continue; }
      if ( inSL && (c === "\n" || c === "\r")) { inSL = false; out += c; i++; continue; }
      if (!inSQ && !inDQ && !inTQ && !inSL && !inML && c === "/" && c2 === "*") { inML = true; out += "  "; i += 2; continue; }
      if ( inML && c === "*" && c2 === "/") { inML = false; out += "  "; i += 2; continue; }

      // inside string/comment: replace with space
      if (inSL || inML || inSQ || inDQ || inTQ) { out += (c === "\n" || c === "\r") ? c : " "; i++; continue; }

      // normal code
      out += c; i++;
    }
    return out;
  }

  // Detect "for(" that contains another "for(" before its matching closing brace
  function hasNestedFor(src) {
    const s = stripCommentsAndStrings(src);
    const len = s.length;
    let i = 0;

    while ((i = s.indexOf("for", i)) !== -1) {
      // ensure it's a real for(
      const after = s.slice(i + 3).trimStart();
      if (!after.startsWith("(")) { i += 3; continue; }

      // find the opening brace of the loop body
      // first, jump to matching ')' of for(...)
      let j = i + 3;
      while (j < len && s[j] !== "(") j++;
      if (j >= len) { i += 3; continue; }
      let depth = 0;
      while (j < len) {
        if (s[j] === "(") depth++;
        else if (s[j] === ")") { depth--; if (depth === 0) { j++; break; } }
        j++;
      }
      // skip whitespace, expect '{'
      while (j < len && /\s/.test(s[j])) j++;
      if (s[j] !== "{") { i += 3; continue; }

      // scan body until matching '}' while tracking nested braces
      let k = j + 1, b = 1;
      while (k < len && b > 0) {
        if (s[k] === "{") b++;
        else if (s[k] === "}") b--;
        k++;
      }
      const body = s.slice(j + 1, k - 1);

      // check if body contains another "for("
      if (body.indexOf("for") !== -1) {
        // quick confirm: look for "for(" ignoring spaces
        if (/\bfor\s*\(/.test(body)) return true;
      }

      i = k; // continue scanning after this loop
    }
    return false;
  }

  function pushIssue(arr, cat, sev, rule, msg, path, line) {
    arr.push({ category: cat, severity: sev, ruleId: rule, message: msg, path, line: line || null });
  }

  function validateFile(path, text) {
    const out = [];
    const L = lines(text);
    const isJS  = /\.m?js$/i.test(path);
    const isXML = /\.xml$/i.test(path);

    // Code Quality
    L.forEach((ln, i) => {
      if (/\s+$/.test(ln)) pushIssue(out, "Code Quality", "info", "trailing-spaces", "Trailing whitespace", path, i + 1);
      if (re.longLine.test(ln)) pushIssue(out, "Code Quality", "warn", "max-line-length", "Line exceeds 160 chars", path, i + 1);
    });

    // Security
    if (isJS) {
      if (re.evalCall.test(text))         pushIssue(out, "Security", "error", "no-eval", "Avoid eval()", path);
      if (re.funcCtor.test(text))         pushIssue(out, "Security", "error", "no-function-constructor", "Avoid Function constructor", path);
      if (re.setTimeoutString.test(text)) pushIssue(out, "Security", "warn",  "no-timer-string", "Use function instead of string for timers", path);
      if (re.htmlDanger.test(text))       pushIssue(out, "Security", "warn",  "unsafe-html", "Potential unsafe HTML usage", path);
      if (re.syncXHR.test(text))          pushIssue(out, "Security", "error", "no-sync-xhr", "Synchronous XHR detected", path);
    }
    if (isXML && /<HTML[\s>]/.test(text)) {
      pushIssue(out, "Security", "warn", "core-HTML", "sap.ui.core.HTML can be unsafe—sanitize content", path);
    }

    // Performance
    if (isJS && hasNestedFor(text)) {
      pushIssue(out, "Performance", "info", "nested-loops", "Nested loops found; verify complexity", path);
    }
    const approxLines = L.length;
    if (approxLines > 2000) {
      pushIssue(out, "Performance", "warn", "file-too-long", `Very large file (~${approxLines} lines)`, path);
    }

    // Naming
    if (/controller\.js$/i.test(path) && !/[A-Z][A-Za-z0-9]*\.controller\.js$/.test(path.split("/").pop()))
      pushIssue(out, "Naming", "info", "controller-name", "Use PascalCase for controllers (e.g., App.controller.js)", path);
    if (/view\.xml$/i.test(path) && !/[A-Z][A-Za-z0-9]*\.view\.xml$/.test(path.split("/").pop()))
      pushIssue(out, "Naming", "info", "view-name", "Use PascalCase for views (e.g., App.view.xml)", path);

    // Deprecated
    if (re.jquerySap.test(text))  pushIssue(out, "Deprecated", "warn", "no-jquery-sap", "Avoid jQuery.sap.*; use sap.ui.require / ES modules", path);
    if (re.sapCommons.test(text)) pushIssue(out, "Deprecated", "warn", "no-sap-ui-commons", "sap.ui.commons is deprecated; use sap.m", path);
    if (re.odataV2.test(text))    pushIssue(out, "Deprecated", "info", "odata-v2", "Prefer OData V4 for new apps", path);

    // Best Practices
    const firstLine = (text.trim().split(/\r?\n/)[0] || "");
    if (isJS && !/^["']use strict["'];?/.test(firstLine))
      pushIssue(out, "Best Practices", "info", "use-strict", "Add 'use strict' at the top of JS modules", path, 1);
    if (re.consoleLog.test(text))
      pushIssue(out, "Best Practices", "info", "no-console", "Remove console logs in production", path);

    return out;
  }

  function shouldValidate(path) {
    // return /\.(m?js|xml|json|properties|ya?ml|css|md)$/i.test(path);
    return /\.(m?js|xml|json|properties|ya?ml|css|md|abap)$/i.test(path);
  }

  return { validateFile, shouldValidate };
});