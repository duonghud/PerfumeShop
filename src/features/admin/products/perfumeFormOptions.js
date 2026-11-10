const API_BASE_URL = 'http://localhost:8080';

export function getPerfumeFormHeaders() {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
}

function getCollection(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    throw new Error('Dữ liệu danh mục API trả về không đúng định dạng.');
}

async function loadCollection(path, label) {
    const response = await fetch(`${API_BASE_URL}/${path}`, {
        headers: getPerfumeFormHeaders(),
    });

    if (!response.ok) {
        throw new Error(`Không thể tải ${label} (HTTP ${response.status}).`);
    }

    return getCollection(await response.json());
}

export function loadPerfumeFormOptions() {
    return Promise.allSettled([
        loadCollection('perfume_types', 'loại nước hoa'),
        loadCollection('fragrances', 'nhóm hương'),
    ]).then(([typesResult, fragrancesResult]) => {
        const errors = [];
        const perfumeTypes = typesResult.status === 'fulfilled' ? typesResult.value : [];
        const fragrances = fragrancesResult.status === 'fulfilled' ? fragrancesResult.value : [];

        if (typesResult.status === 'rejected') errors.push(typesResult.reason.message);
        if (fragrancesResult.status === 'rejected') errors.push(fragrancesResult.reason.message);

        return { perfumeTypes, fragrances, errors };
    });
}
