export const timetableExportDetailsSelect = {
    id: true,
    name: true,
    version: true,
    status: true,
    publishedAt: true,
    term: {
        select: {
            id: true,
            name: true,
            session: {
                select: {
                    id: true,
                    name: true,
                    school: {
                        select: {
                            id: true,
                            name: true,
                            logoUrl: true,
                            address: true,
                            phone: true,
                            workingDays: true,
                        },
                    },
                },
            },
        },
    },
};
