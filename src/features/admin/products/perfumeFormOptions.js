import { apiRequest } from '../../../shared/api/api';

function getCollection(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    throw new Error('Dữ liệu danh mục API trả về không đúng định dạng.');
}

async function loadCollection(path, label) {
    try {
        return getCollection(await apiRequest(`/${path}`));
    } catch (error) {
        throw new Error(`Không thể tải ${label}: ${error.message}`);
    }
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
