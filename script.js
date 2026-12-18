const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRz4VmL1ECPDmmWwU9jR8HSH27H_tKpTMfSGQuXwbmZXcayOwP8i5lYaWTDmLkq42Ymj0vrUk0EcW7l/pub?gid=0&single=true&output=csv';

async function fetchAndParseCSV(url) {
    const response = await fetch(url);
    const csvText = await response.text();
    return parseCSV(csvText);
}

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(header => header.trim());
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const values = [];
        let inQuote = false;
        let currentField = '';

        for (let j = 0; j < line.length; j++) {
            const char = line[j];

            if (char === '"') {
                inQuote = !inQuote;
                // Handle escaped quotes: if the next char is also a quote, it\'s an escaped quote
                if (inQuote && line[j + 1] === '"') {
                    currentField += '"';
                    j++; // Skip the next quote
                }
            } else if (char === ',' && !inQuote) {
                values.push(currentField.trim());
                currentField = '';
            } else {
                currentField += char;
            }
        }
        values.push(currentField.trim()); // Add the last field

        const row = {};
        for (let j = 0; j < headers.length; j++) {
            row[headers[j]] = values[j] !== undefined ? values[j].trim() : ''; // Handle cases where values might be missing
            if (headers[j] === 'Imagem' && row[headers[j]]) {
                row[headers[j]] = row[headers[j]].split(';').map(url => url.trim());
            }
        }
        // Log para verificar o valor de 'Imagem' após o parsing
        if (row.Imagem) {
            console.log('Parsed Image (before split):', row.Imagem);
        }
        data.push(row);
    }
    return data;
}

function formatPrice(price) {
    if (!price) return price;
    let cleanPrice = String(price).trim();
    
    // Se o preço for um número inteiro (ex: "109"), adiciona ",00"
    if (/^\d+$/.test(cleanPrice)) {
        cleanPrice += ',00';
    }
    // Se contiver vírgula com apenas 1 dígito decimal (ex: "189,9"), adiciona o "0" no final
    else if (/,\d$/.test(cleanPrice)) {
        cleanPrice += '0';
    }
    
    const normalizedPrice = cleanPrice.replace(',', '.');
    const numericPrice = parseFloat(normalizedPrice);
    return isNaN(numericPrice) ? price : numericPrice.toFixed(2).replace('.', ',');
}


function displayShoes(shoes, containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Container with ID "${containerId}" not found.`);
        return;
    }
    container.innerHTML = ''; // Limpar conteúdo existente

    if (shoes.length === 0) {
        container.innerHTML = '<p>Nenhum calçado encontrado para este tipo.</p>';
        return;
    }

    shoes.forEach(shoe => {
        // Log para verificar o valor de 'Imagem' antes de ser usado na tag <img>
        if (shoe.Imagem) {
            console.log('Display Image (before render):', shoe.Imagem);
        }
        const shoeCard = document.createElement('div');
        shoeCard.className = 'shoe-card';
        shoeCard.innerHTML = `
            <div class="shoe-images">
                ${(Array.isArray(shoe.Imagem) && shoe.Imagem.some(imgSrc => imgSrc && imgSrc.trim() !== ''))
                    ? shoe.Imagem.map(imgSrc => imgSrc && imgSrc.trim() !== '' ? `<img src="${imgSrc}" alt="${shoe.Nome}">` : '').join('')
                    : (shoe.Imagem && shoe.Imagem.trim() !== '' ? `<img src="${shoe.Imagem}" alt="${shoe.Nome}">` : "")
                }
            </div>
            <h3>${shoe.Nome}</h3>
            <p><strong>Marca:</strong> ${shoe.Marca}<strong>&emsp;</strong>
                <strong>Cor:</strong> ${shoe.Cor}</p>
            <p>
                ${shoe.Promo && shoe.Promo.trim() !== ''
                    ? `<strong>Preço:</strong> <span class="old-price">${formatPrice(shoe.Preco)}</span><strong>&emsp;Promoção:</strong> <span class="promo-price">${formatPrice(shoe.Promo)}</span>`
                    : `<strong>Preço:</strong> <span>${formatPrice(shoe.Preco)}</span>`
                }
            </p>
            <p><strong>Numeração disponível:</strong></p>
            <p class="shoe-numeration">${shoe.Numeracao && shoe.Numeracao.trim() !== '' ? shoe.Numeracao.split(';').map(num => `<span class="numeration-box">${num.trim()}</span>`).join('') : 'Indisponível!'}</p>
            <!-- <p><strong>Descrição:</strong> ${shoe.Descricao}</p> -->
        `;
        container.appendChild(shoeCard);
        // Cria e desabilita o botão de compartilhamento inicialmente para cada card
        toggleShareButton(shoeCard, null, shoe.Nome);
    });
}

// Lógica para carregar os dados e exibir na página atual
document.addEventListener('DOMContentLoaded', async () => {
    const allShoes = await fetchAndParseCSV(SPREADSHEET_URL);
    const currentPage = window.location.pathname.split('/').pop();
    let filteredShoes = [];
    let containerId = 'shoes-container'; // ID padrão do container

    if (currentPage === 'botas.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Tipo && shoe.Tipo.toLowerCase() === 'bota');
    } else if (currentPage === 'sapatos.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Tipo && shoe.Tipo.toLowerCase() === 'sapato' || shoe.Tipo.toLowerCase() === 'mocassim' || shoe.Tipo.toLowerCase() === 'mule' || shoe.Tipo.toLowerCase() === 'scarpin' || shoe.Tipo.toLowerCase() === 'slingback');
    } else if (currentPage === 'tenis.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Tipo && shoe.Tipo.toLowerCase() === 'tênis');
    } else if (currentPage === 'flats.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Tipo && shoe.Tipo.toLowerCase() === 'sandália' || shoe.Tipo.toLowerCase() === 'tamanco' || shoe.Tipo.toLowerCase() === 'chinelo' || shoe.Tipo.toLowerCase() === 'tamanco');
    } else if (currentPage === 'outlet.html') {
        filteredShoes = allShoes.filter(shoe => !shoe.Preco || shoe.Preco.trim() === '');
    } else if (currentPage === 'promo.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Promo && shoe.Promo.trim() !== '' && !isNaN(parseFloat(shoe.Promo)));
    } else if (currentPage === 'sandalias.html') {
        filteredShoes = allShoes.filter(shoe => shoe.Tipo && shoe.Tipo.toLowerCase() === 'sandália' || shoe.Tipo.toLowerCase() === 'tamanco' || shoe.Tipo.toLowerCase() === 'chinelo' || shoe.Tipo.toLowerCase() === 'rasteira');
    } else {
        // Para a página principal ou outros, exibir todos os calçados
        filteredShoes = allShoes;
    }

    // Ordenar os calçados por nome antes de exibir
    if (filteredShoes.length > 0) {
        filteredShoes.sort((a, b) => {
            const nameA = a.Nome.toUpperCase(); // ignore upper and lowercase
            const nameB = b.Nome.toUpperCase(); // ignore upper and lowercase
            if (nameA < nameB) {
                return -1;
            }
            if (nameA > nameB) {
                return 1;
            }
            return 0; // names must be equal
        });
    }

    displayShoes(filteredShoes, containerId);

    // Ajusta o padding-top do body com base na altura do cabeçalho
    function adjustBodyPadding() {
        const header = document.querySelector("header");
        if (header) {
            document.body.style.paddingTop = `${header.offsetHeight}px`;
        }
    }

    // Chama a função ao carregar a página e ao redimensionar
    adjustBodyPadding();
    window.addEventListener("resize", adjustBodyPadding);

    const shoesContainer = document.getElementById(containerId);
    if (shoesContainer) {
        shoesContainer.addEventListener("click", (event) => {
            if (event.target.classList.contains("numeration-box")) {
                const shoeNumber = event.target.textContent.trim();
                const shoeCard = event.target.closest(".shoe-card");
                if (shoeCard) {
                    const shoeNameElement = shoeCard.querySelector("h3");
                    const shoeName = shoeNameElement ? shoeNameElement.textContent.trim() : "Calçado Desconhecido";

                    // Desmarca qualquer numeração selecionada previamente neste card
                    const previouslySelected = shoeCard.querySelector(".numeration-box.selected");
                    if (previouslySelected && previouslySelected !== event.target) {
                        previouslySelected.classList.remove("selected");
                    }

                    // Alterna a seleção do número atual
                    event.target.classList.toggle("selected");

                    const isSelected = event.target.classList.contains("selected");
                    let selectedNumber = "";
                    if (isSelected) {
                        selectedNumber = shoeNumber;
                    }

                    // Armazenar o número selecionado e o nome do calçado no dataset do shoeCard
                    shoeCard.dataset.selectedNumber = selectedNumber;
                    shoeCard.dataset.shoeName = shoeName;

                    toggleShareButton(shoeCard, isSelected ? selectedNumber : null, shoeName);
                }
            }
        });
    }
});

function toggleShareButton(shoeCard, selectedNumber, shoeName) {
    let shareButton = shoeCard.querySelector(".share-button");

    // Se o botão não existe, cria-o uma vez (isso é chamado da displayShoes)
    if (!shareButton) {
        shareButton = document.createElement("button");
        shareButton.className = "share-button";
        shareButton.textContent = "Tenho interesse.";
        shoeCard.appendChild(shareButton);

        shareButton.addEventListener("click", () => {
            const currentSelectedNumber = shoeCard.dataset.selectedNumber;
            const currentShoeName = shoeCard.dataset.shoeName;

            if (currentSelectedNumber) {
                const whatsappNumber = "555193257074";
                const pageLink = window.location.href;
                const message = `Olá, tenho interesse no calçado ${currentShoeName}, número ${currentSelectedNumber}. Link: ${pageLink}`;
                const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
                window.open(whatsappLink, "_blank");
            } else {
                alert("Por favor, selecione um número de calçado antes de expressar interesse.");
            }
        });
    }

    // Habilita ou desabilita o botão com base na seleção
    if (selectedNumber) {
        shareButton.disabled = false;
    } else {
        shareButton.disabled = true;
    }
}
