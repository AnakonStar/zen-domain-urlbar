(() => {
    "use strict";

    /*
     * Zen Domain URL Bar
     * Sine / Zen Browser
     *
     * The actual URL bar value is never changed.
     * Only its visual representation is changed while unfocused.
     */

    const PREF_PREFIX =
        "extensions.zendomainurlbar.";

    const STYLE_ID =
        "zen-domain-urlbar-style";

    const URLBAR_MODE_ATTR =
        "zen-domain-mode";

    const FOCUSED_ATTR =
        "zen-domain-focused";

    const DOMAIN_ATTR =
        "data-zen-domain";

    let initialized = false;

    function getBoolPref(
        name,
        defaultValue
    ) {
        try {
            if (
                !Services.prefs.prefHasUserValue(
                    name
                )
            ) {
                return defaultValue;
            }

            return Services.prefs.getBoolPref(
                name
            );
        } catch {
            return defaultValue;
        }
    }

    function isEnabled() {
        return getBoolPref(
            `${PREF_PREFIX}enabled`,
            true
        );
    }

    function isCentered() {
        return getBoolPref(
            `${PREF_PREFIX}centered`,
            true
        );
    }

    function hideWWW() {
        return getBoolPref(
            `${PREF_PREFIX}hideWWW`,
            false
        );
    }

    function getURLBar() {
        return document.getElementById(
            "urlbar"
        );
    }

    function getURLInput() {
        return document.getElementById(
            "urlbar-input"
        );
    }

    function getInputBox() {
        return getURLBar()?.querySelector(
            ".urlbar-input-box"
        );
    }

    function isURLBarFocused() {
        const urlbar =
            getURLBar();

        const input =
            getURLInput();

        if (!urlbar || !input) {
            return false;
        }

        return (
            document.activeElement === input ||
            urlbar.matches(":focus-within") ||
            urlbar.getAttribute(
                "focused"
            ) === "true"
        );
    }

    function getCurrentURI() {
        try {
            return (
                gBrowser
                    ?.selectedBrowser
                    ?.currentURI || null
            );
        } catch {
            return null;
        }
    }

    function getCurrentDomain() {
        const uri =
            getCurrentURI();

        if (!uri) {
            return "";
        }

        const scheme =
            String(
                uri.scheme || ""
            ).toLowerCase();

        /*
         * Only normal web pages.
         */
        if (
            scheme !== "http" &&
            scheme !== "https"
        ) {
            return "";
        }

        let host = "";

        try {
            host = uri.host || "";
        } catch {
            return "";
        }

        if (!host) {
            return "";
        }

        if (hideWWW()) {
            host = host.replace(
                /^www\./i,
                ""
            );
        }

        return host;
    }

    function clearVisualState() {
        const urlbar =
            getURLBar();

        const inputBox =
            getInputBox();

        if (urlbar) {
            urlbar.removeAttribute(
                URLBAR_MODE_ATTR
            );

            urlbar.removeAttribute(
                FOCUSED_ATTR
            );

            urlbar.removeAttribute(
                "zen-domain-centered"
            );
        }

        inputBox?.removeAttribute(
            DOMAIN_ATTR
        );
    }

    function showFullURL() {
        const urlbar =
            getURLBar();

        const inputBox =
            getInputBox();

        if (!urlbar) {
            return;
        }

        urlbar.setAttribute(
            FOCUSED_ATTR,
            "true"
        );

        urlbar.removeAttribute(
            URLBAR_MODE_ATTR
        );

        urlbar.removeAttribute(
            "zen-domain-centered"
        );

        inputBox?.removeAttribute(
            DOMAIN_ATTR
        );
    }

    function showDomain() {
        const urlbar =
            getURLBar();

        const input =
            getURLInput();

        const inputBox =
            getInputBox();

        if (
            !urlbar ||
            !input ||
            !inputBox
        ) {
            return;
        }

        if (!isEnabled()) {
            clearVisualState();
            return;
        }

        if (isURLBarFocused()) {
            showFullURL();
            return;
        }

        const domain =
            getCurrentDomain();

        if (!domain) {
            clearVisualState();
            return;
        }

        inputBox.setAttribute(
            DOMAIN_ATTR,
            domain
        );

        urlbar.setAttribute(
            URLBAR_MODE_ATTR,
            "true"
        );

        urlbar.removeAttribute(
            FOCUSED_ATTR
        );

        urlbar.toggleAttribute(
            "zen-domain-centered",
            isCentered()
        );
    }

    function injectStyle() {
        document
            .getElementById(
                STYLE_ID
            )
            ?.remove();

        const style =
            document.createElement(
                "style"
            );

        style.id =
            STYLE_ID;

        style.textContent = `
            /*
             * Unfocused state:
             * hide only the visual text of the real input.
             */
            #urlbar[zen-domain-mode="true"]
                #urlbar-input {
                color: transparent !important;
                -webkit-text-fill-color: transparent !important;
                caret-color: transparent !important;
                text-shadow: none !important;
            }

            /*
             * Domain presentation.
             */
            #urlbar[zen-domain-mode="true"]
                .urlbar-input-box::after {
                content: attr(data-zen-domain);

                position: absolute;

                inset: 0;

                display: flex;

                align-items: center;

                justify-content: center;

                pointer-events: none;

                white-space: nowrap;

                overflow: hidden;

                text-overflow: ellipsis;

                padding: 0 12px;

                font: inherit;

                line-height: normal;

                text-align: center;

                color: var(
                    --toolbar-field-color,
                    currentColor
                );

                opacity: 1;

                z-index: 2;
            }

            /*
             * Centered presentation.
             */
            #urlbar[zen-domain-mode="true"]
                #urlbar-input {
                text-align: center !important;
            }

            /*
             * Focused state:
             * restore the real URL visually.
             */
            #urlbar[zen-domain-focused="true"]
                #urlbar-input {
                color: var(
                    --toolbar-field-color,
                    currentColor
                ) !important;

                -webkit-text-fill-color:
                    var(
                        --toolbar-field-color,
                        currentColor
                    ) !important;

                caret-color: currentColor !important;

                text-align: left !important;
            }

            #urlbar[zen-domain-focused="true"]
                .urlbar-input-box::after {
                content: none !important;
            }
        `;

        document.documentElement.appendChild(
            style
        );
    }

    function setupFocusEvents() {
        document.addEventListener(
            "mousedown",
            event => {
                const urlbar =
                    event.target?.closest?.(
                        "#urlbar"
                    );

                if (!urlbar) {
                    return;
                }

                showFullURL();
            },
            true
        );

        document.addEventListener(
            "focusin",
            event => {
                const urlbar =
                    event.target?.closest?.(
                        "#urlbar"
                    );

                if (!urlbar) {
                    return;
                }

                showFullURL();
            },
            true
        );

        document.addEventListener(
            "focusout",
            event => {
                const urlbar =
                    event.target?.closest?.(
                        "#urlbar"
                    );

                if (!urlbar) {
                    return;
                }

                setTimeout(
                    showDomain,
                    40
                );
            },
            true
        );
    }

    function setupNavigationEvents() {
        if (!gBrowser) {
            return;
        }

        gBrowser.addTabsProgressListener({
            onLocationChange(
                browser
            ) {
                if (
                    browser !==
                    gBrowser.selectedBrowser
                ) {
                    return;
                }

                /*
                 * Location changes do not require
                 * a DOM observer.
                 */
                setTimeout(
                    showDomain,
                    50
                );
            }
        });

        gBrowser.tabContainer.addEventListener(
            "TabSelect",
            () => {
                setTimeout(
                    showDomain,
                    50
                );
            }
        );
    }

    function setupPreferenceObserver() {
        try {
            Services.prefs.addObserver(
                PREF_PREFIX,
                {
                    observe() {
                        setTimeout(
                            showDomain,
                            0
                        );
                    }
                }
            );
        } catch (error) {
            console.warn(
                "ZenDomainURLBar: preference observer failed",
                error
            );
        }
    }

    function setupURLBarAvailability() {
        /*
         * Zen may recreate the URL bar during
         * some UI changes. We therefore use a
         * lightweight interval only until the
         * URL bar is available, instead of a
         * permanent subtree MutationObserver.
         */
        let attempts = 0;

        const timer =
            setInterval(() => {
                attempts++;

                if (
                    getURLBar() &&
                    getURLInput() &&
                    getInputBox()
                ) {
                    clearInterval(
                        timer
                    );

                    showDomain();

                    return;
                }

                /*
                 * Stop trying after 30 seconds.
                 * Navigation/focus events can still
                 * update the state later.
                 */
                if (attempts >= 60) {
                    clearInterval(
                        timer
                    );
                }
            }, 500);
    }

    function init() {
        if (initialized) {
            return;
        }

        initialized = true;

        injectStyle();
        setupFocusEvents();
        setupNavigationEvents();
        setupPreferenceObserver();
        setupURLBarAvailability();

        setTimeout(
            showDomain,
            250
        );

        console.log(
            "ZenDomainURLBar: Loaded"
        );
    }

    if (
        document.readyState ===
        "loading"
    ) {
        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );
    } else {
        setTimeout(
            init,
            100
        );
    }
})();
