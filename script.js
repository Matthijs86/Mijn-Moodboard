
/* ======================================
   MIJN MOODBOARD
   SCRIPT.JS - VERSIE 2
   Permanente opslag met IndexedDB
   ====================================== */


/* ======================================
   1. ELEMENTEN OPHALEN
   ====================================== */

const categorieContainer =
    document.getElementById("categorieContainer");

const categorieToevoegen =
    document.getElementById("categorieToevoegen");

const startpagina =
    document.getElementById("startpagina");

const moodboardPagina =
    document.getElementById("moodboardPagina");

const moodboardTitel =
    document.getElementById("moodboardTitel");

const terugNaarStart =
    document.getElementById("terugNaarStart");

const moodboardWerkvlak =
    document.getElementById("moodboardWerkvlak");

const prullenbakPagina =
    document.getElementById("prullenbakPagina");

const prullenbakWerkvlak =
    document.getElementById("prullenbakWerkvlak");

const prullenbakOpenen =
    document.getElementById("prullenbakOpenen");

const terugNaarPrullenbak =
    document.getElementById("terugNaarPrullenbak");

const afbeeldingToevoegen =
    document.getElementById("afbeeldingToevoegen");

const afbeeldingUpload =
    document.getElementById("afbeeldingUpload");

const notitieToevoegen =
    document.getElementById("notitieToevoegen");

const linkToevoegen =
    document.getElementById("linkToevoegen");

const afbeeldingBijsnijden =
    document.getElementById("afbeeldingBijsnijden");

const bijsnijdenCanvas =
    document.getElementById("bijsnijdenCanvas");

const bijsnijdenWerkvlak =
    document.getElementById("bijsnijdenWerkvlak");

const bijsnijdenAnnuleren =
    document.getElementById("bijsnijdenAnnuleren");

const bijsnijdenBevestigen =
    document.getElementById("bijsnijdenBevestigen");



/* ======================================
   2. CATEGORIEËN
   ====================================== */

const standaardCategorieen = [
    { naam: "Tuin", icoon: "🌿" },
    { naam: "Woonkamer", icoon: "🛋️" },
    { naam: "Gang", icoon: "🚪" },
    { naam: "Keuken", icoon: "🍽️" },
    { naam: "Slaapkamer", icoon: "🛏️" },
    { naam: "Badkamer", icoon: "🛁" }
];

let categorieen = [];

let actieveCategorie = null;

let gedeeldeLink = null;

let database = null;

let actieveAfbeeldingUrls = [];


/* ======================================
   3. INDEXEDDB INSTELLEN
   ====================================== */

const DATABASE_NAAM = "MijnMoodboardDatabase";

const DATABASE_VERSIE = 1;

function databaseOpenen() {

    return new Promise((resolve, reject) => {

        const aanvraag = indexedDB.open(
            DATABASE_NAAM,
            DATABASE_VERSIE
        );

        aanvraag.onupgradeneeded = (event) => {

            const db = event.target.result;

            if (!db.objectStoreNames.contains("onderdelen")) {

                const opslag = db.createObjectStore(
                    "onderdelen",
                    { keyPath: "id" }
                );

                opslag.createIndex(
                    "categorie",
                    "categorie",
                    { unique: false }
                );

            }

        };

        aanvraag.onsuccess = (event) => {

            database = event.target.result;

            database.onversionchange = () => {
                database.close();
            };

            resolve(database);

        };

        aanvraag.onerror = () => {

            reject(aanvraag.error);

        };

    });

}


/* ======================================
   4. GEGEVENS OPSLAAN
   ====================================== */

function onderdeelOpslaan(onderdeel) {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readwrite"
        );

        const opslag = transactie.objectStore("onderdelen");

        opslag.put(onderdeel);

        transactie.oncomplete = () => resolve();

        transactie.onerror = () => reject(transactie.error);

        transactie.onabort = () => reject(transactie.error);

    });

}


/* ======================================
   5. GEGEVENS OPHALEN
   ====================================== */

function onderdelenOphalen(categorie) {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readonly"
        );

        const opslag = transactie.objectStore("onderdelen");

        const index = opslag.index("categorie");

        const aanvraag = index.getAll(categorie);

        aanvraag.onsuccess = () => {

            resolve(aanvraag.result);

        };

        aanvraag.onerror = () => {

            reject(aanvraag.error);

        };

    });

}

// ALLE ONDERDELEN OPHALEN VOOR DE BACK-UP

function alleOnderdelenOphalen() {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readonly"
        );

        const opslag = transactie.objectStore("onderdelen");

        const aanvraag = opslag.getAll();

        aanvraag.onsuccess = () => {
            resolve(aanvraag.result);
        };

        aanvraag.onerror = () => {
            reject(aanvraag.error);
        };

    });

}

// VERWIJDERDE ONDERDELEN OPHALEN

async function verwijderdeOnderdelenOphalen() {

    const onderdelen = await alleOnderdelenOphalen();

    return onderdelen.filter(
        onderdeel => onderdeel.verwijderd === true
    );

}

// PRULLENBAK WEERGEVEN

async function prullenbakWeergeven() {

    prullenbakWerkvlak.innerHTML = "";

    try {

        const onderdelen = await verwijderdeOnderdelenOphalen();

        onderdelen.sort(
            (a, b) => b.verwijderdOp - a.verwijderdOp
        );

        if (onderdelen.length === 0) {

            const leeg = document.createElement("p");

            leeg.className = "lege-sectie-tekst";
            leeg.textContent = "Je prullenbak is leeg. ❤️";

            prullenbakWerkvlak.appendChild(leeg);

            return;

        }

        onderdelen.forEach(onderdeel => {

            const kaart = document.createElement("div");

            kaart.className = "prullenbak-onderdeel";

            const titel = document.createElement("h3");

            if (onderdeel.type === "afbeelding") {
                titel.textContent = "📸 Verwijderde foto";
            } else if (onderdeel.type === "notitie") {
                titel.textContent = "📝 Verwijderde notitie";
            } else if (onderdeel.type === "link") {
                titel.textContent = "🔗 Verwijderde weblink";
            }

            kaart.appendChild(titel);

            const categorie = document.createElement("p");

            categorie.textContent =
                "Oorspronkelijke categorie: " + onderdeel.categorie;

            kaart.appendChild(categorie);

            if (onderdeel.type === "notitie") {

                const tekst = document.createElement("p");

                tekst.textContent = onderdeel.tekst;

                kaart.appendChild(tekst);

            }

            if (onderdeel.type === "link") {

                const linkTitel = document.createElement("p");

                linkTitel.textContent = onderdeel.titel;

                kaart.appendChild(linkTitel);

            }

            const knoppen = document.createElement("div");

            knoppen.className = "prullenbak-knoppen";

            const terugzetten = document.createElement("button");

            terugzetten.type = "button";
            terugzetten.textContent = "↩️ Terugzetten";

            terugzetten.addEventListener("click", async () => {

                await onderdeelTerugzetten(onderdeel.id);

                await prullenbakWeergeven();

            });

            const definitiefVerwijderen =
                document.createElement("button");

            definitiefVerwijderen.type = "button";
            definitiefVerwijderen.textContent = "🗑️ Definitief verwijderen";

            definitiefVerwijderen.addEventListener("click", async () => {

                const bevestiging = confirm(
                    "Weet je zeker dat je dit onderdeel definitief wilt verwijderen?"
                );

                if (!bevestiging) {
                    return;
                }

                await onderdeelDefinitiefVerwijderen(onderdeel.id);

                await prullenbakWeergeven();

            });

            knoppen.appendChild(terugzetten);
            knoppen.appendChild(definitiefVerwijderen);

            kaart.appendChild(knoppen);

            prullenbakWerkvlak.appendChild(kaart);

        });

    } catch (fout) {

        console.error("Prullenbak kon niet worden geladen:", fout);

        alert("De prullenbak kon niet worden geladen.");

    }

}

// ONDERDEEL TERUGZETTEN UIT DE PRULLENBAK

function onderdeelTerugzetten(id) {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readwrite"
        );

        const opslag = transactie.objectStore("onderdelen");

        const aanvraag = opslag.get(id);

        aanvraag.onsuccess = () => {

            const onderdeel = aanvraag.result;

            if (!onderdeel) {
                return;
            }

            onderdeel.verwijderd = false;

            delete onderdeel.verwijderdOp;

            opslag.put(onderdeel);

        };

        aanvraag.onerror = () => {
            reject(aanvraag.error);
        };

        transactie.oncomplete = () => resolve();

        transactie.onerror = () => reject(transactie.error);

        transactie.onabort = () => reject(transactie.error);

    });

}


// ONDERDEEL DEFINITIEF VERWIJDEREN

function onderdeelDefinitiefVerwijderen(id) {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readwrite"
        );

        const opslag = transactie.objectStore("onderdelen");

        opslag.delete(id);

        transactie.oncomplete = () => resolve();

        transactie.onerror = () => reject(transactie.error);

        transactie.onabort = () => reject(transactie.error);

    });

}

// BESTAND OMZETTEN NAAR DATA-URL

function bestandNaarDataUrl(bestand) {

    return new Promise((resolve, reject) => {

        const lezer = new FileReader();

        lezer.onload = () => {
            resolve(lezer.result);
        };

        lezer.onerror = () => {
            reject(lezer.error);
        };

        lezer.readAsDataURL(bestand);

    });

}

// DATA-URL OMZETTEN NAAR BESTAND

function dataUrlNaarBlob(dataUrl) {

    const delen = dataUrl.split(",");

    const mimeMatch = delen[0].match(/data:(.*?);base64/);

    const mimeType = mimeMatch
        ? mimeMatch[1]
        : "application/octet-stream";

    const binary = atob(delen[1]);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return new Blob(
        [bytes],
        { type: mimeType }
    );

}

// BACK-UP TERUGZETTEN

async function backupTerugzetten(bestand) {

    try {

        const inhoud = await bestand.text();

        const backup = JSON.parse(inhoud);

        // CONTROLEREN OF DE BACK-UP GELDIG IS

        if (
            !backup ||
            backup.versie !== 1 ||
            !Array.isArray(backup.categorieen) ||
            !Array.isArray(backup.onderdelen)
        ) {
            alert("Dit is geen geldige Mijn Moodboard-back-up.");
            return;
        }

        // CONTROLEREN OF DE CATEGORIEËN GELDIG ZIJN

        const categorieenGeldig = backup.categorieen.every(
            categorie =>
                categorie &&
                typeof categorie.naam === "string" &&
                categorie.naam.trim() !== ""
        );

        if (!categorieenGeldig) {
            alert("De categorieën in deze back-up zijn niet geldig.");
            return;
        }

        // CONTROLEREN OF DE ONDERDELEN GELDIG ZIJN

        const onderdelenGeldig = backup.onderdelen.every(
            onderdeel =>
                onderdeel &&
                onderdeel.id !== undefined &&
                typeof onderdeel.categorie === "string" &&
                typeof onderdeel.type === "string"
        );

        if (!onderdelenGeldig) {
            alert("De onderdelen in deze back-up zijn niet geldig.");
            return;
        }

        // BEVESTIGEN VOORDAT HUIDIGE GEGEVENS WORDEN VERVANGEN

        const bevestiging = confirm(
            "Deze back-up vervangt je volledige huidige moodboard, inclusief alle categorieën, foto's, notities en weblinks. Weet je het zeker?"
        );

        if (!bevestiging) {
            return;
        }

        const nieuweOnderdelen = [];

        for (const onderdeel of backup.onderdelen) {

            const kopie = { ...onderdeel };

            if (
                typeof kopie.bestand === "string" &&
                kopie.bestand.startsWith("data:")
            ) {
                kopie.bestand = dataUrlNaarBlob(
                    kopie.bestand
                );
            }

            nieuweOnderdelen.push(kopie);

        }

        // HUIDIGE ONDERDELEN VERVANGEN

        await new Promise((resolve, reject) => {

            const transactie = database.transaction(
                "onderdelen",
                "readwrite"
            );

            const opslag = transactie.objectStore("onderdelen");

            opslag.clear();

            for (const onderdeel of nieuweOnderdelen) {
                opslag.put(onderdeel);
            }

            transactie.oncomplete = () => resolve();

            transactie.onerror = () => {
                reject(transactie.error);
            };

            transactie.onabort = () => {
                reject(transactie.error);
            };

        });

        // CATEGORIEËN VERVANGEN

        categorieen = backup.categorieen;

        categorieenOpslaan();

        categorieenWeergeven();

        alert("Je back-up is succesvol teruggezet! ❤️");

    } catch (fout) {

        console.error(fout);

        alert(
            "Het terugzetten is niet gelukt. Je huidige moodboard is niet bewust vervangen."
        );

    }

}

// BACK-UP DOWNLOADEN

async function backupDownloaden() {

    try {

        const onderdelen = await alleOnderdelenOphalen();

        const onderdelenVoorBackup = [];

        for (const onderdeel of onderdelen) {

            const kopie = { ...onderdeel };

            if (onderdeel.bestand instanceof Blob) {

                kopie.bestand = await bestandNaarDataUrl(
                    onderdeel.bestand
                );

            }

            onderdelenVoorBackup.push(kopie);

        }

        const backup = {
            versie: 1,
            aangemaakt: new Date().toISOString(),
            categorieen: categorieen,
            onderdelen: onderdelenVoorBackup
        };

        const json = JSON.stringify(backup, null, 2);

        const bestand = new Blob(
            [json],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(bestand);

        const link = document.createElement("a");

        link.href = url;
        link.download = "mijn-moodboard-backup.json";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

        alert("Je back-up is succesvol gedownload! ❤️");

    } catch (fout) {

        console.error(fout);

        alert("Het downloaden van de back-up is niet gelukt.");

    }

}

/* ======================================
   6. GEGEVENS VERWIJDEREN
   ====================================== */

function onderdeelVerwijderen(id) {

    return new Promise((resolve, reject) => {

        const transactie = database.transaction(
            "onderdelen",
            "readwrite"
        );

        const opslag = transactie.objectStore("onderdelen");

        const aanvraag = opslag.get(id);

        aanvraag.onsuccess = () => {

            const onderdeel = aanvraag.result;

            if (!onderdeel) {
                resolve();
                return;
            }

            onderdeel.verwijderd = true;
            onderdeel.verwijderdOp = Date.now();

            opslag.put(onderdeel);

        };

        aanvraag.onerror = () => {
            reject(aanvraag.error);
        };

        transactie.oncomplete = () => resolve();

        transactie.onerror = () => reject(transactie.error);

        transactie.onabort = () => reject(transactie.error);

    });

}


/* ======================================
   7. UNIEKE ID MAKEN
   ====================================== */

function nieuwID() {

    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2)
    );

}


/* ======================================
   8. CATEGORIEËN OPSLAAN
   ====================================== */

function categorieenOpslaan() {

    localStorage.setItem(
        "moodboardCategorieen",
        JSON.stringify(categorieen)
    );

}


/* ======================================
   9. CATEGORIEËN LADEN
   ====================================== */

function categorieenLaden() {

    const opgeslagen = localStorage.getItem(
        "moodboardCategorieen"
    );

    if (opgeslagen) {

        try {

            const gegevens = JSON.parse(opgeslagen);

            categorieen = Array.isArray(gegevens)
                ? gegevens.filter(
                    item =>
                        item &&
                        typeof item.naam === "string" &&
                        item.naam.trim()
                )
                : [...standaardCategorieen];

        } catch (fout) {

            console.error(
                "Categorieën konden niet worden geladen:",
                fout
            );

            categorieen = [...standaardCategorieen];

        }

    } else {

        categorieen = [...standaardCategorieen];

        categorieenOpslaan();

    }

    categorieenWeergeven();

}


/* ======================================
   10. CATEGORIEËN WEERGEVEN
   ====================================== */

function categorieenWeergeven() {

    categorieContainer.innerHTML = "";

    categorieen.forEach((categorie) => {

        const kaart = document.createElement("button");

        kaart.type = "button";

        kaart.className = "categorie-kaart";

        const icoon = document.createElement("span");

        icoon.className = "categorie-icoon";

        icoon.textContent = categorie.icoon || "📌";

        const naam = document.createElement("span");

        naam.textContent = categorie.naam;

        kaart.appendChild(icoon);

        kaart.appendChild(naam);

        kaart.addEventListener("click", () => {

            moodboardOpenen(categorie);

        });

        categorieContainer.appendChild(kaart);

    });

}


/* ======================================
   11. NIEUWE CATEGORIE TOEVOEGEN
   ====================================== */

categorieToevoegen.addEventListener("click", () => {

    const naam = prompt(
        "Hoe wil je de nieuwe categorie noemen?"
    );

    if (!naam || !naam.trim()) {
        return;
    }

    const nieuweNaam = naam.trim();

    const bestaatAl = categorieen.some(
        categorie =>
            categorie.naam.toLowerCase() ===
            nieuweNaam.toLowerCase()
    );

    if (bestaatAl) {

        alert("Deze categorie bestaat al.");

        return;

    }

    categorieen.push({

        naam: nieuweNaam,

        icoon: "📌"

    });

    categorieenOpslaan();

    categorieenWeergeven();

});

// BACK-UP DOWNLOADKNOP

const backupDownloadKnop = document.getElementById(
    "backupDownloaden"
);

backupDownloadKnop.addEventListener("click", backupDownloaden);

// BACK-UP UPLOADKNOP

const backupUploadKnop = document.getElementById(
    "backupUploaden"
);

const backupBestand = document.getElementById(
    "backupBestand"
);

console.log("Back-up uploadknop:", backupUploadKnop);
console.log("Back-up bestandsveld:", backupBestand);

backupUploadKnop.addEventListener("click", () => {

    console.log("Uploadknop aangeklikt");

    backupBestand.click();

});

// GEKOZEN BACK-UP VERWERKEN

backupBestand.addEventListener("change", async () => {

    const bestand = backupBestand.files[0];

    if (!bestand) {
        return;
    }

    await backupTerugzetten(bestand);

    backupBestand.value = "";

});
/* ======================================
   12. OUDE AFBEELDING-URLS OPRUIMEN
   ====================================== */

function afbeeldingUrlsOpruimen() {

    actieveAfbeeldingUrls.forEach(url => {

        URL.revokeObjectURL(url);

    });

    actieveAfbeeldingUrls = [];

}


/* ======================================
   13. MOODBOARD OPENEN
   ====================================== */

async function moodboardOpenen(categorie) {

    actieveCategorie = categorie.naam;

    // GEDEELDE LINK OPSLAAN
    if (gedeeldeLink) {

        const onderdeel = {

            id: nieuwID(),

            categorie: actieveCategorie,

            type: "link",

            titel: gedeeldeLink.titel,

            url: gedeeldeLink.url,

            aangemaakt: Date.now()

        };

        try {

            await onderdeelOpslaan(onderdeel);

            gedeeldeLink = null;

            alert("De weblink is toegevoegd aan " + actieveCategorie + "!");

        } catch (fout) {

            console.error(fout);

            alert("De gedeelde weblink kon niet worden opgeslagen.");

        }

    }

    moodboardTitel.textContent = categorie.naam;

    startpagina.classList.add("verborgen");

    moodboardPagina.classList.remove("verborgen");

    await moodboardWeergeven();

}





/* ======================================
   14. MOODBOARD TERUG LADEN
   ====================================== */


async function moodboardWeergeven() {

    afbeeldingUrlsOpruimen();

    moodboardWerkvlak.innerHTML = "";
    moodboardWerkvlak.style.minHeight = "";

    try {

        const onderdelen = await onderdelenOphalen(
    actieveCategorie
);

const actieveOnderdelen = onderdelen.filter(
    onderdeel => onderdeel.verwijderd !== true
);

        onderdelen.sort(
            (a, b) => a.aangemaakt - b.aangemaakt
        );

        // DRIE APARTE ONDERDELEN MAKEN

        const fotosSectie = document.createElement("section");
        fotosSectie.className = "moodboard-sectie fotos-sectie";

        const fotosTitel = document.createElement("h3");
        fotosTitel.textContent = "📸 Mijn foto's";

        const fotoRaster = document.createElement("div");
        fotoRaster.className = "foto-raster";

        fotosSectie.appendChild(fotosTitel);
        fotosSectie.appendChild(fotoRaster);


        const notitiesSectie = document.createElement("section");
        notitiesSectie.className = "moodboard-sectie notities-sectie";

        const notitiesTitel = document.createElement("h3");
        notitiesTitel.textContent = "📝 Mijn notities";

        const notitiesLijst = document.createElement("div");
        notitiesLijst.className = "onderdelen-lijst";

        notitiesSectie.appendChild(notitiesTitel);
        notitiesSectie.appendChild(notitiesLijst);


        const linksSectie = document.createElement("section");
        linksSectie.className = "moodboard-sectie links-sectie";

        const linksTitel = document.createElement("h3");
        linksTitel.textContent = "🔗 Mijn weblinks";

        const linksLijst = document.createElement("div");
        linksLijst.className = "onderdelen-lijst";

        linksSectie.appendChild(linksTitel);
        linksSectie.appendChild(linksLijst);


        // ONDERDELEN VERDELEN

        const fotos = actieveOnderdelen.filter(
    onderdeel => onderdeel.type === "afbeelding"
);

const notities = actieveOnderdelen.filter(
    onderdeel => onderdeel.type === "notitie"
);

const links = actieveOnderdelen.filter(
    onderdeel => onderdeel.type === "link"
);


        // FOTO'S WEERGEVEN

        if (fotos.length === 0) {

            const leeg = document.createElement("p");
            leeg.className = "lege-sectie-tekst";
            leeg.textContent = "Je foto's verschijnen hier.";

            fotoRaster.appendChild(leeg);

        } else {

            fotos.forEach(onderdeel => {
                onderdeelWeergeven(onderdeel, fotoRaster);
            });

        }


        // NOTITIES WEERGEVEN

        if (notities.length === 0) {

            const leeg = document.createElement("p");
            leeg.className = "lege-sectie-tekst";
            leeg.textContent = "Je notities verschijnen hier.";

            notitiesLijst.appendChild(leeg);

        } else {

            notities.forEach(onderdeel => {
                onderdeelWeergeven(onderdeel, notitiesLijst);
            });

        }


        // WEBLINKS WEERGEVEN

        if (links.length === 0) {

            const leeg = document.createElement("p");
            leeg.className = "lege-sectie-tekst";
            leeg.textContent = "Je weblinks verschijnen hier.";

            linksLijst.appendChild(leeg);

        } else {

            links.forEach(onderdeel => {
                onderdeelWeergeven(onderdeel, linksLijst);
            });

        }


        // ALLE DRIE DE SECTIES OP HET WERKVLAK PLAATSEN

        moodboardWerkvlak.appendChild(fotosSectie);
        moodboardWerkvlak.appendChild(notitiesSectie);
        moodboardWerkvlak.appendChild(linksSectie);

    } catch (fout) {

        console.error(
            "Moodboard kon niet worden geladen:",
            fout
        );

        alert(
            "Het moodboard kon niet worden geladen."
        );

    }

}


/* ======================================
   15. TERUG NAAR STARTPAGINA
   ====================================== */

terugNaarStart.addEventListener("click", () => {

    afbeeldingUrlsOpruimen();

    moodboardPagina.classList.add("verborgen");

    startpagina.classList.remove("verborgen");

    actieveCategorie = null;

});

/* ======================================
   16. PRULLENBAK OPENEN EN SLUITEN
   ====================================== */

// PRULLENBAK OPENEN

prullenbakOpenen.addEventListener("click", async () => {

    startpagina.classList.add("verborgen");

    prullenbakPagina.classList.remove("verborgen");

    await prullenbakWeergeven();

});


// TERUG NAAR STARTPAGINA VANUIT PRULLENBAK

terugNaarPrullenbak.addEventListener("click", () => {

    prullenbakPagina.classList.add("verborgen");

    startpagina.classList.remove("verborgen");

});


/* ======================================
   16. LEGE TEKST VERWIJDEREN
   ====================================== */

function legeTekstControleren() {

    const legeTekst = moodboardWerkvlak.querySelector(
        ".lege-moodboard-tekst"
    );

    if (legeTekst) {

        legeTekst.remove();

    }

}

/* ======================================
   ONDERDELEN VRIJ VERPLAATSEN
   ====================================== */

function verslepenInstellen(kaart, onderdeel) {

    let actief = false;
    let pointerId = null;

    let offsetX = 0;
    let offsetY = 0;

    kaart.addEventListener("pointerdown", (event) => {

        // Knoppen en weblinks blijven gewoon aanklikbaar.
        if (event.target.closest("button, a")) {
            return;
        }

        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        event.preventDefault();

        const kaartRect = kaart.getBoundingClientRect();

        offsetX = event.clientX - kaartRect.left;
        offsetY = event.clientY - kaartRect.top;

        actief = true;
        pointerId = event.pointerId;

        kaart.setPointerCapture(event.pointerId);

    });

    kaart.addEventListener("pointermove", (event) => {

        if (!actief || event.pointerId !== pointerId) {
            return;
        }

        event.preventDefault();

        const werkvlakRect =
            moodboardWerkvlak.getBoundingClientRect();

        const maximaleLinks =
            Math.max(
                0,
                moodboardWerkvlak.clientWidth - kaart.offsetWidth
            );

        const links = Math.min(
            maximaleLinks,
            Math.max(
                0,
                event.clientX - werkvlakRect.left - offsetX
            )
        );

        const boven = Math.max(
            0,
            event.clientY - werkvlakRect.top - offsetY
        );

        kaart.style.left = `${links}px`;
        kaart.style.top = `${boven}px`;

        werkvlakHoogteBijwerken();

    });

    async function verplaatsingOpslaan(event) {

        if (!actief || event.pointerId !== pointerId) {
            return;
        }

        actief = false;
        pointerId = null;

        onderdeel.x = Math.round(
            parseFloat(kaart.style.left) || 0
        );

        onderdeel.y = Math.round(
            parseFloat(kaart.style.top) || 0
        );

        try {

            await onderdeelOpslaan(onderdeel);

        } catch (fout) {

            console.error(
                "Nieuwe positie opslaan mislukt:",
                fout
            );

            alert(
                "De nieuwe positie kon niet worden opgeslagen."
            );

        }

        werkvlakHoogteBijwerken();

    }

    kaart.addEventListener(
        "pointerup",
        verplaatsingOpslaan
    );

    kaart.addEventListener(
        "pointercancel",
        verplaatsingOpslaan
    );

}


/* ======================================
   HOOGTE MOODBOARD WERKVLAK BIJWERKEN
   ====================================== */

function werkvlakHoogteBijwerken() {

    const kaarten = Array.from(
        moodboardWerkvlak.querySelectorAll(
            ".moodboard-onderdeel"
        )
    );

    const laagstePunt = kaarten.reduce(
        (hoogste, kaart) => {

            return Math.max(
                hoogste,
                kaart.offsetTop + kaart.offsetHeight
            );

        },
        0
    );

    const minimaleHoogte = window.innerHeight * 0.65;

    moodboardWerkvlak.style.minHeight =
        `${Math.max(minimaleHoogte, laagstePunt + 20)}px`;

}


/* ======================================
   17. NIEUW ONDERDEEL WEERGEVEN
   ====================================== */

function onderdeelWeergeven(onderdeel, bestemming) {

    const kaart = document.createElement("div");

    kaart.className = "moodboard-kaart";

// ACTIEKNOPPEN PAS NA AANTIKKEN TONEN

function actiesTonenNaTik(kaart, acties) {

    acties.hidden = true;

    kaart.addEventListener("click", (event) => {

        if (
            event.target.closest(
                "button, a, input, textarea"
            )
        ) {
            return;
        }

        acties.hidden = false;

    });

}


    // VERWIJDERKNOP MAKEN

    function verwijderKnopMaken(naVerwijderen = null) {

        const knop = document.createElement("button");

        knop.type = "button";
        knop.className = "onderdeel-verwijderen";
        knop.textContent = "×";
        knop.title = "Verwijder dit onderdeel";
        knop.setAttribute(
            "aria-label",
            "Verwijder dit onderdeel"
        );

        knop.addEventListener("click", async () => {

            if (!confirm("Wil je dit onderdeel verwijderen?")) {
                return;
            }

            try {

                await onderdeelVerwijderen(onderdeel.id);

                if (naVerwijderen) {
                    naVerwijderen();
                }

                await moodboardWeergeven();

            } catch (fout) {

                console.error(fout);
                alert("Verwijderen is niet gelukt.");

            }

        });

        return knop;

    }


    // FOTO

    if (onderdeel.type === "afbeelding") {

        const fotoKnop = document.createElement("button");

        fotoKnop.type = "button";
        fotoKnop.className = "foto-thumbnail";
        fotoKnop.title = "Tik om de foto groot te bekijken";

        const afbeelding = document.createElement("img");

        const url = URL.createObjectURL(onderdeel.bestand);

        actieveAfbeeldingUrls.push(url);

        afbeelding.src = url;
        afbeelding.alt = "Mijn inspiratieafbeelding";

        fotoKnop.appendChild(afbeelding);


        // FOTO GROOT OPENEN

        fotoKnop.addEventListener("click", () => {

            const viewer = document.createElement("div");

            viewer.className = "foto-viewer";

            viewer.style.flexDirection = "column";
            viewer.style.gap = "15px";


            const sluitKnop = document.createElement("button");

            sluitKnop.type = "button";
            sluitKnop.className = "foto-viewer-sluiten";
            sluitKnop.textContent = "×";
            sluitKnop.setAttribute(
                "aria-label",
                "Foto sluiten"
            );


            const groteAfbeelding = document.createElement("img");

            groteAfbeelding.src = url;
            groteAfbeelding.alt = "Mijn inspiratieafbeelding";

            groteAfbeelding.style.maxHeight = "78vh";


            function viewerSluiten() {

                viewer.remove();

                document.removeEventListener(
                    "keydown",
                    escapeSluiten
                );

            }


            function escapeSluiten(event) {

                if (event.key === "Escape") {
                    viewerSluiten();
                }

            }


            sluitKnop.addEventListener(
                "click",
                viewerSluiten
            );


            viewer.addEventListener("click", (event) => {

                if (event.target === viewer) {
                    viewerSluiten();
                }

            });


            // ACTIEKNOPPEN BIJ DE GROTE FOTO

            const acties = document.createElement("div");

            acties.style.display = "flex";
            acties.style.alignItems = "center";
            acties.style.justifyContent = "center";
            acties.style.gap = "15px";


            // FAVORIET

            const favorietKnop = document.createElement("button");

            favorietKnop.type = "button";

            favorietKnop.textContent =
                onderdeel.favoriet ? "❤️" : "🤍";

            favorietKnop.title = "Favoriet maken";
            favorietKnop.style.fontSize = "28px";
            favorietKnop.style.padding = "8px 18px";
            favorietKnop.style.borderRadius = "12px";
            favorietKnop.style.border = "none";
            favorietKnop.style.background = "#ffffff";


            favorietKnop.addEventListener("click", async () => {

                const oudeFavoriet = onderdeel.favoriet === true;

                onderdeel.favoriet = !oudeFavoriet;

                try {

                    await onderdeelOpslaan(onderdeel);

                    favorietKnop.textContent =
                        onderdeel.favoriet ? "❤️" : "🤍";

                } catch (fout) {

                    onderdeel.favoriet = oudeFavoriet;

                    console.error(fout);

                    alert("De favoriet kon niet worden opgeslagen.");

                }

            });


            acties.appendChild(favorietKnop);

            acties.appendChild(
                verwijderKnopMaken(viewerSluiten)
            );


            viewer.appendChild(sluitKnop);
            viewer.appendChild(groteAfbeelding);
            viewer.appendChild(acties);

            document.body.appendChild(viewer);

            document.addEventListener(
                "keydown",
                escapeSluiten
            );

        });


        kaart.appendChild(fotoKnop);

    }


    // NOTITIE

    if (onderdeel.type === "notitie") {

        kaart.classList.add("notitie-kaart");


        const regel = document.createElement("div");

        regel.className = "notitie-regel";


        const tekst = document.createElement("p");

        tekst.className = "notitie-tekst";
        tekst.textContent = onderdeel.tekst;


        // ACTIEKNOPPEN

        const knoppen = document.createElement("div");

        knoppen.className = "notitie-acties";


        // BEWERKEN

        const bewerkenKnop = document.createElement("button");

        bewerkenKnop.type = "button";
        bewerkenKnop.textContent = "✏️";
        bewerkenKnop.title = "Notitie bewerken";


        bewerkenKnop.addEventListener("click", () => {

            const invoer = document.createElement("textarea");

            invoer.value = onderdeel.tekst;
            invoer.className = "onderdeel-invoer";


            const opslaanKnop = document.createElement("button");

            opslaanKnop.type = "button";
            opslaanKnop.textContent = "💾 Opslaan";


            const annulerenKnop = document.createElement("button");

            annulerenKnop.type = "button";
            annulerenKnop.textContent = "Annuleren";


            const bewerkKnoppen = document.createElement("div");

            bewerkKnoppen.className = "kaart-knoppen";

            bewerkKnoppen.appendChild(opslaanKnop);
            bewerkKnoppen.appendChild(annulerenKnop);


            kaart.innerHTML = "";

            kaart.appendChild(invoer);
            kaart.appendChild(bewerkKnoppen);
            kaart.appendChild(verwijderKnopMaken());


            opslaanKnop.addEventListener("click", async () => {

                const nieuweTekst = invoer.value.trim();

                if (!nieuweTekst) {

                    alert("Een notitie mag niet leeg zijn.");

                    return;

                }

                onderdeel.tekst = nieuweTekst;

                try {

                    await onderdeelOpslaan(onderdeel);

                    await moodboardWeergeven();

                } catch (fout) {

                    console.error(fout);

                    alert("De notitie kon niet worden opgeslagen.");

                }

            });


            annulerenKnop.addEventListener("click", () => {

                moodboardWeergeven();

            });


            invoer.focus();

        });


        knoppen.appendChild(bewerkenKnop);
        knoppen.appendChild(verwijderKnopMaken());


        regel.appendChild(tekst);
        regel.appendChild(knoppen);

        kaart.appendChild(regel);


        actiesTonenNaTik(kaart, knoppen);

    }


    // WEBLINK

    if (onderdeel.type === "link") {

        kaart.classList.add("link-kaart");


        const titel = document.createElement("p");

        titel.className = "link-titel";

        titel.textContent =
            onderdeel.titel || "🔗 Interessante website";


        const link = document.createElement("a");

        link.href = onderdeel.url;
        link.textContent = onderdeel.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";


        kaart.appendChild(titel);
        kaart.appendChild(link);


        // ACTIEKNOPPEN

        const knoppen = document.createElement("div");

        knoppen.className = "kaart-knoppen";


        // BEWERKEN

        const bewerkenKnop = document.createElement("button");

        bewerkenKnop.type = "button";
        bewerkenKnop.textContent = "✏️";
        bewerkenKnop.title = "Weblink bewerken";


        bewerkenKnop.addEventListener("click", () => {

            const titelInvoer = document.createElement("input");

            titelInvoer.type = "text";
            titelInvoer.value = onderdeel.titel || "";
            titelInvoer.placeholder = "Titel van de website";
            titelInvoer.className = "onderdeel-invoer";


            const linkInvoer = document.createElement("input");

            linkInvoer.type = "url";
            linkInvoer.value = onderdeel.url;
            linkInvoer.placeholder = "https://...";
            linkInvoer.className = "onderdeel-invoer";


            const opslaanKnop = document.createElement("button");

            opslaanKnop.type = "button";
            opslaanKnop.textContent = "💾 Opslaan";


            const annulerenKnop = document.createElement("button");

            annulerenKnop.type = "button";
            annulerenKnop.textContent = "Annuleren";


            const bewerkKnoppen = document.createElement("div");

            bewerkKnoppen.className = "kaart-knoppen";

            bewerkKnoppen.appendChild(opslaanKnop);
            bewerkKnoppen.appendChild(annulerenKnop);


            kaart.innerHTML = "";

            kaart.appendChild(titelInvoer);
            kaart.appendChild(linkInvoer);
            kaart.appendChild(bewerkKnoppen);
            kaart.appendChild(verwijderKnopMaken());


            opslaanKnop.addEventListener("click", async () => {

                const nieuweTitel = titelInvoer.value.trim();

                const nieuweUrl = linkInvoer.value.trim();

                let veiligeUrl;


                try {

                    veiligeUrl = new URL(nieuweUrl);

                } catch (fout) {

                    alert("Vul een geldige weblink in.");

                    return;

                }


                if (
                    veiligeUrl.protocol !== "https:" &&
                    veiligeUrl.protocol !== "http:"
                ) {

                    alert("Gebruik een gewone website-link.");

                    return;

                }


                if (!nieuweTitel) {

                    alert("Vul een titel in.");

                    return;

                }


                onderdeel.titel = nieuweTitel;

                onderdeel.url = veiligeUrl.href;


                try {

                    await onderdeelOpslaan(onderdeel);

                    await moodboardWeergeven();

                } catch (fout) {

                    console.error(fout);

                    alert("De weblink kon niet worden opgeslagen.");

                }

            });


            annulerenKnop.addEventListener("click", () => {

                moodboardWeergeven();

            });


            titelInvoer.focus();

        });


        knoppen.appendChild(bewerkenKnop);
        knoppen.appendChild(verwijderKnopMaken());

        kaart.appendChild(knoppen);


        actiesTonenNaTik(kaart, knoppen);

    }


    bestemming.appendChild(kaart);

}



/* ======================================
   18. CONTROLEREN ACTIEVE CATEGORIE
   ====================================== */

function controleerActieveCategorie() {

    if (!actieveCategorie) {

        alert("Open eerst een categorie.");

        return false;

    }

    return true;

}


/* ======================================
   19. AFBEELDING TOEVOEGEN
   ====================================== */

afbeeldingToevoegen.addEventListener("click", () => {

    if (!controleerActieveCategorie()) {
        return;
    }

    afbeeldingUpload.click();

});



/* ======================================
   AFBEELDING KLAARZETTEN VOOR BIJSNIJDEN
   ====================================== */

let afbeeldingVoorBijsnijden = null;
let bestandVoorBijsnijden = null;
let bijsnijdenSelectie = null;


afbeeldingUpload.addEventListener("change", (event) => {

    const bestand = event.target.files[0];

    if (!bestand) {
        return;
    }

    if (!controleerActieveCategorie()) {
        afbeeldingUpload.value = "";
        return;
    }

    if (!bestand.type.startsWith("image/")) {
        afbeeldingUpload.value = "";
        return;
    }

    afbeeldingVoorBijsnijden = new Image();

    bestandVoorBijsnijden = bestand;

    afbeeldingVoorBijsnijden.onload = () => {

        bijsnijdenCanvas.width =
            afbeeldingVoorBijsnijden.naturalWidth;

        bijsnijdenCanvas.height =
            afbeeldingVoorBijsnijden.naturalHeight;

        bijsnijdenSelectie = {

            x: afbeeldingVoorBijsnijden.naturalWidth * 0.1,

            y: afbeeldingVoorBijsnijden.naturalHeight * 0.1,

            breedte: afbeeldingVoorBijsnijden.naturalWidth * 0.8,

            hoogte: afbeeldingVoorBijsnijden.naturalHeight * 0.8

        };

        afbeeldingBijsnijden.classList.remove("verborgen");

        bijsnijdenTekenen();

        afbeeldingUpload.value = "";

    };

    afbeeldingVoorBijsnijden.onerror = () => {

        alert("Deze afbeelding kan niet worden geopend.");

        afbeeldingUpload.value = "";

    };

    afbeeldingVoorBijsnijden.src =
        URL.createObjectURL(bestand);

});

/* ======================================
   AFBEELDING BIJSNIJDEN - TEKENEN
   ====================================== */

function bijsnijdenTekenen() {

    if (!afbeeldingVoorBijsnijden || !bijsnijdenSelectie) {
        return;
    }

    const context = bijsnijdenCanvas.getContext("2d");

    const breedte = bijsnijdenCanvas.width;
    const hoogte = bijsnijdenCanvas.height;

    const selectie = bijsnijdenSelectie;

    // Originele afbeelding tekenen

    context.clearRect(0, 0, breedte, hoogte);

    context.drawImage(
        afbeeldingVoorBijsnijden,
        0,
        0,
        breedte,
        hoogte
    );

    // Donker maken buiten het selectiekader

    context.fillStyle = "rgba(0, 0, 0, 0.55)";

    context.fillRect(0, 0, breedte, hoogte);

    // Geselecteerde gedeelte weer helder tekenen

    context.clearRect(
        selectie.x,
        selectie.y,
        selectie.breedte,
        selectie.hoogte
    );

    context.drawImage(
        afbeeldingVoorBijsnijden,
        selectie.x,
        selectie.y,
        selectie.breedte,
        selectie.hoogte,
        selectie.x,
        selectie.y,
        selectie.breedte,
        selectie.hoogte
    );

    // Rand van het selectiekader

    context.strokeStyle = "#ffffff";
    context.lineWidth = Math.max(2, breedte / 400);

    context.strokeRect(
        selectie.x,
        selectie.y,
        selectie.breedte,
        selectie.hoogte
    );

    // Vier hoekpunten tekenen

    const hoeken = [

        [selectie.x, selectie.y],

        [selectie.x + selectie.breedte, selectie.y],

        [selectie.x, selectie.y + selectie.hoogte],

        [selectie.x + selectie.breedte, selectie.y + selectie.hoogte]

    ];

    context.fillStyle = "#ffffff";

    for (const hoek of hoeken) {

        context.beginPath();

        context.arc(
            hoek[0],
            hoek[1],
            Math.max(8, breedte / 100),
            0,
            Math.PI * 2
        );

        context.fill();

    }

}


/* ======================================
   AFBEELDING BIJSNIJDEN - BEDIENING
   ====================================== */

let bijsnijdenBeweging = null;
let bijsnijdenStart = null;


bijsnijdenCanvas.addEventListener("pointerdown", (event) => {

    if (!bijsnijdenSelectie) {
        return;
    }

    event.preventDefault();

    const rechthoek = bijsnijdenCanvas.getBoundingClientRect();

    const schaalX = bijsnijdenCanvas.width / rechthoek.width;
    const schaalY = bijsnijdenCanvas.height / rechthoek.height;

    const x = (event.clientX - rechthoek.left) * schaalX;
    const y = (event.clientY - rechthoek.top) * schaalY;

    const selectie = bijsnijdenSelectie;


    const hoeken = [

        { naam: "linksboven", x: selectie.x, y: selectie.y },

        { naam: "rechtsboven", x: selectie.x + selectie.breedte, y: selectie.y },

        { naam: "linksonder", x: selectie.x, y: selectie.y + selectie.hoogte },

        {
            naam: "rechtsonder",
            x: selectie.x + selectie.breedte,
            y: selectie.y + selectie.hoogte
        }

    ];

   const hoek = hoeken.find((punt) => {

    return Math.hypot(
        (x - punt.x) / schaalX,
        (y - punt.y) / schaalY
    ) < 32;

});

    if (hoek) {

        bijsnijdenBeweging = hoek.naam;

    } else if (

        x >= selectie.x &&
        x <= selectie.x + selectie.breedte &&
        y >= selectie.y &&
        y <= selectie.y + selectie.hoogte

    ) {

        bijsnijdenBeweging = "verplaatsen";

    } else {

        return;

    }

    bijsnijdenStart = {

        x: x,
        y: y,

        selectieX: selectie.x,
        selectieY: selectie.y,

        selectieBreedte: selectie.breedte,
        selectieHoogte: selectie.hoogte

    };

    bijsnijdenCanvas.setPointerCapture(event.pointerId);

});


bijsnijdenCanvas.addEventListener("pointermove", (event) => {

    if (!bijsnijdenBeweging || !bijsnijdenStart) {
        return;
    }

    event.preventDefault();

    const rechthoek = bijsnijdenCanvas.getBoundingClientRect();

    const schaalX = bijsnijdenCanvas.width / rechthoek.width;
    const schaalY = bijsnijdenCanvas.height / rechthoek.height;

    const x = (event.clientX - rechthoek.left) * schaalX;
    const y = (event.clientY - rechthoek.top) * schaalY;

    const verschilX = x - bijsnijdenStart.x;
    const verschilY = y - bijsnijdenStart.y;

    const selectie = bijsnijdenSelectie;

    const minimum = 30;

    if (bijsnijdenBeweging === "verplaatsen") {

        selectie.x = Math.max(
            0,
            Math.min(
                bijsnijdenCanvas.width - selectie.breedte,
                bijsnijdenStart.selectieX + verschilX
            )
        );

        selectie.y = Math.max(
            0,
            Math.min(
                bijsnijdenCanvas.height - selectie.hoogte,
                bijsnijdenStart.selectieY + verschilY
            )
        );

    }

    if (bijsnijdenBeweging === "linksboven") {

        const nieuweX = Math.max(
            0,
            Math.min(
                bijsnijdenStart.selectieX + bijsnijdenStart.selectieBreedte - minimum,
                bijsnijdenStart.selectieX + verschilX
            )
        );

        const nieuweY = Math.max(
            0,
            Math.min(
                bijsnijdenStart.selectieY + bijsnijdenStart.selectieHoogte - minimum,
                bijsnijdenStart.selectieY + verschilY
            )
        );

        selectie.breedte =
            bijsnijdenStart.selectieBreedte +
            bijsnijdenStart.selectieX - nieuweX;

        selectie.hoogte =
            bijsnijdenStart.selectieHoogte +
            bijsnijdenStart.selectieY - nieuweY;

        selectie.x = nieuweX;
        selectie.y = nieuweY;

    }

    if (bijsnijdenBeweging === "rechtsboven") {

        selectie.breedte = Math.max(
            minimum,
            Math.min(
                bijsnijdenCanvas.width - selectie.x,
                bijsnijdenStart.selectieBreedte + verschilX
            )
        );

        const nieuweY = Math.max(
            0,
            Math.min(
                bijsnijdenStart.selectieY + bijsnijdenStart.selectieHoogte - minimum,
                bijsnijdenStart.selectieY + verschilY
            )
        );

        selectie.hoogte =
            bijsnijdenStart.selectieHoogte +
            bijsnijdenStart.selectieY - nieuweY;

        selectie.y = nieuweY;

    }

    if (bijsnijdenBeweging === "linksonder") {

        const nieuweX = Math.max(
            0,
            Math.min(
                bijsnijdenStart.selectieX + bijsnijdenStart.selectieBreedte - minimum,
                bijsnijdenStart.selectieX + verschilX
            )
        );

        selectie.breedte =
            bijsnijdenStart.selectieBreedte +
            bijsnijdenStart.selectieX - nieuweX;

        selectie.x = nieuweX;

        selectie.hoogte = Math.max(
            minimum,
            Math.min(
                bijsnijdenCanvas.height - selectie.y,
                bijsnijdenStart.selectieHoogte + verschilY
            )
        );

    }

    if (bijsnijdenBeweging === "rechtsonder") {

        selectie.breedte = Math.max(
            minimum,
            Math.min(
                bijsnijdenCanvas.width - selectie.x,
                bijsnijdenStart.selectieBreedte + verschilX
            )
        );

        selectie.hoogte = Math.max(
            minimum,
            Math.min(
                bijsnijdenCanvas.height - selectie.y,
                bijsnijdenStart.selectieHoogte + verschilY
            )
        );

    }

    bijsnijdenTekenen();

});


function bijsnijdenStoppen(event) {

    bijsnijdenBeweging = null;
    bijsnijdenStart = null;

}


bijsnijdenCanvas.addEventListener("pointerup", bijsnijdenStoppen);

bijsnijdenCanvas.addEventListener("pointercancel", bijsnijdenStoppen);


/* ======================================
   AFBEELDING BIJSNIJDEN - OPSLAAN
   ====================================== */

// Bijsnijden annuleren

bijsnijdenAnnuleren.addEventListener("click", () => {

    afbeeldingBijsnijden.classList.add("verborgen");

    afbeeldingVoorBijsnijden = null;
    bestandVoorBijsnijden = null;
    bijsnijdenSelectie = null;

});


// Bijsnijden bevestigen en opslaan

bijsnijdenBevestigen.addEventListener("click", async () => {

    if (
        !afbeeldingVoorBijsnijden ||
        !bestandVoorBijsnijden ||
        !bijsnijdenSelectie
    ) {
        return;
    }

    const selectie = bijsnijdenSelectie;

    const resultaatCanvas = document.createElement("canvas");

    resultaatCanvas.width = Math.round(selectie.breedte);
    resultaatCanvas.height = Math.round(selectie.hoogte);

    const context = resultaatCanvas.getContext("2d");

    context.drawImage(
        afbeeldingVoorBijsnijden,
        selectie.x,
        selectie.y,
        selectie.breedte,
        selectie.hoogte,
        0,
        0,
        resultaatCanvas.width,
        resultaatCanvas.height
    );

    try {

        const afbeeldingBlob = await new Promise((resolve, reject) => {

            resultaatCanvas.toBlob((blob) => {

                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error("Afbeelding bijsnijden mislukt."));
                }

            }, "image/png");

        });

        const onderdeel = {

            id: nieuwID(),

            categorie: actieveCategorie,

            type: "afbeelding",

            naam: bestandVoorBijsnijden.name,

            bestand: afbeeldingBlob,

            aangemaakt: Date.now() + Math.random()

        };

        await onderdeelOpslaan(onderdeel);

        afbeeldingBijsnijden.classList.add("verborgen");

        afbeeldingVoorBijsnijden = null;
        bestandVoorBijsnijden = null;
        bijsnijdenSelectie = null;

        await moodboardWeergeven();

    } catch (fout) {

        console.error("Afbeelding opslaan mislukt:", fout);

        alert(
            "De bijgesneden afbeelding kon niet worden opgeslagen."
        );

    }

});



/* ======================================
   20. TEKSTNOTITIE TOEVOEGEN
   ====================================== */

notitieToevoegen.addEventListener("click", async () => {

    if (!controleerActieveCategorie()) {
        return;
    }

    const tekst = prompt(
        "Wat wil je op je moodboard noteren?"
    );

    if (!tekst || !tekst.trim()) {
        return;
    }

    const onderdeel = {

        id: nieuwID(),

        categorie: actieveCategorie,

        type: "notitie",

        tekst: tekst.trim(),

        aangemaakt: Date.now()

    };

    try {

        await onderdeelOpslaan(onderdeel);

        await moodboardWeergeven();

    } catch (fout) {

        console.error(fout);

        alert("De notitie kon niet worden opgeslagen.");

    }

});


/* ======================================
   21. WEBLINK TOEVOEGEN
   ====================================== */

linkToevoegen.addEventListener("click", async () => {

    if (!controleerActieveCategorie()) {
        return;
    }

    const invoer = prompt(
        "Plak hier de link naar de website of webshop:"
    );

    if (!invoer || !invoer.trim()) {
        return;
    }

    // Zoek de website-link in de gekopieerde tekst
    let urlTekst = invoer.trim();

    const gevondenUrl = urlTekst.match(
        /(?:https?:\/\/|www\.)[^\s]+/i
    );

    if (gevondenUrl) {
        urlTekst = gevondenUrl[0];
    }

    // Verwijder leestekens achter de link
    urlTekst = urlTekst.replace(/[),.;!?]+$/, "");

    // Voeg https:// toe als dat ontbreekt
    if (!/^https?:\/\//i.test(urlTekst)) {
        urlTekst = "https://" + urlTekst;
    }

    let veiligeUrl;

    try {

        veiligeUrl = new URL(urlTekst);

    } catch (fout) {

        alert("Dit is geen geldige weblink.");

        return;

    }

    if (
        veiligeUrl.protocol !== "https:" &&
        veiligeUrl.protocol !== "http:"
    ) {

        alert("Gebruik een gewone website-link.");

        return;

    }

    const onderdeel = {

        id: nieuwID(),

        categorie: actieveCategorie,

        type: "link",

        titel: "🔗 Interessante website",

        url: veiligeUrl.href,

        aangemaakt: Date.now()

    };

    try {

        await onderdeelOpslaan(onderdeel);

        await moodboardWeergeven();

    } catch (fout) {

        console.error(fout);

        alert("De weblink kon niet worden opgeslagen.");

    }

});



/* ======================================
   22. APP STARTEN
   ====================================== */

async function appStarten() {

    try {

        // GEDEELDE LINK ONTVANGEN

const parameters = new URLSearchParams(window.location.search);

const ontvangenUrl =
    parameters.get("url") || parameters.get("text");

if (ontvangenUrl) {

    let urlTekst = ontvangenUrl.trim();

    // Haal de URL uit eventuele aanvullende tekst
    const gevondenUrl = urlTekst.match(/https?:\/\/[^\s]+/i);

    if (gevondenUrl) {
        urlTekst = gevondenUrl[0];
    }

    try {

        const url = new URL(
            urlTekst.startsWith("http")
                ? urlTekst
                : "https://" + urlTekst
        );

        if (
            url.protocol === "https:" ||
            url.protocol === "http:"
        ) {

            gedeeldeLink = {
                url: url.href,
                titel: parameters.get("title") || "🔗 Interessante website"
            };

        }

    } catch (fout) {

        console.error("Gedeelde link is ongeldig:", fout);

    }

}

        if (!("indexedDB" in window)) {

            throw new Error(
                "IndexedDB wordt niet ondersteund."
            );

        }

        await databaseOpenen();

        categorieenLaden();

        console.log(
            "Mijn Moodboard is gestart. IndexedDB is actief."
        );

    } catch (fout) {

        console.error(
            "De app kon niet worden gestart:",
            fout
        );

        alert(
            "De opslag van Mijn Moodboard kon niet worden geopend. Controleer je browser."
        );

    }

}

appStarten();
