const instances = new WeakSet();
const EPSILON = 1e-10;

function createMatrix(rows, cols, value) {
    return Array.from({ length: rows }, (_, i) =>
        Array.from({ length: cols }, (_, j) => {
            if (typeof value === 'function') {
                return value(i, j);
            }

            return value === undefined ? Math.random() : value;
        })
    );
}

function createDiagonalMatrix(values) {
    return values.map((value, i) =>
        values.map((_, j) => i === j ? value : 0)
    );
}

function attachProperties(matrix) {
    instances.add(matrix);

    Object.defineProperties(matrix, {
        rows: { get: () => matrix.length },
        cols: { get: () => matrix[0].length },
        get: { value: (i, j) => matrix[i][j] },
        set: {
            value: (i, j, value) => {
                matrix[i][j] = value;
            }
        },
        det: { get: () => determinant(matrix) },
        rank: { get: () => matrixRank(matrix) }
    });

    return matrix;
}

function Mtrx(rows, cols, value) {
    let matrix;

    if (Array.isArray(rows)) {
        matrix = Array.isArray(rows[0])
            ? rows.map(row => [...row])
            : createDiagonalMatrix(rows);
    } else {
        rows = rows === undefined ? 1 : rows;
        cols = cols === undefined ? rows : cols;

        matrix = createMatrix(rows, cols, value);
    }

    return attachProperties(matrix);
}

function determinant(matrix) {
    const n = matrix.length;

    if (n !== matrix[0].length) return NaN;
    if (n === 1) return matrix[0][0];

    let result = 0;

    for (let j = 0; j < n; j++) {
        const minor = matrix.slice(1).map(row =>
            row.filter((_, index) => index !== j)
        );

        result += (-1) ** j *
            matrix[0][j] *
            determinant(minor);
    }

    return result;
}

function findPivot(matrix, startRow, column) {
    let pivot = startRow;

    for (let i = startRow + 1; i < matrix.length; i++) {
        if (Math.abs(matrix[i][column]) >
            Math.abs(matrix[pivot][column])) {
            pivot = i;
        }
    }

    return pivot;
}

function swapRows(matrix, first, second) {
    [matrix[first], matrix[second]] =
        [matrix[second], matrix[first]];
}

function matrixRank(matrix) {
    const a = matrix.map(row => [...row]);

    return gaussianElimination(a);
}

function gaussianElimination(matrix, identity = false) {
    const rows = matrix.length;
    const cols = identity ? rows : matrix[0].length;

    let rank = 0;

    for (let col = 0; col < cols && rank < rows; col++) {
        const pivot = findPivot(matrix, rank, col);

        if (Math.abs(matrix[pivot][col]) < EPSILON) {
            continue;
        }

        swapRows(matrix, rank, pivot);

        const divisor = matrix[rank][col];

        for (let j = 0; j < matrix[rank].length; j++) {
            matrix[rank][j] /= divisor;
        }

        for (let i = 0; i < rows; i++) {
            if (i === rank) continue;

            const factor = matrix[i][col];

            for (let j = 0; j < matrix[i].length; j++) {
                matrix[i][j] -= factor * matrix[rank][j];
            }
        }

        rank++;
    }

    return rank;
}

Mtrx.isMtrx = matrix =>
    Array.isArray(matrix) && instances.has(matrix);

Mtrx.isMtrxLike = matrix =>
    Array.isArray(matrix) &&
    matrix.length > 0 &&
    matrix.every(row =>
        Array.isArray(row) &&
        row.length === matrix[0].length
    );

Mtrx.isSameShape = (a, b) =>
    Mtrx.isMtrxLike(a) &&
    Mtrx.isMtrxLike(b) &&
    a.length === b.length &&
    a[0].length === b[0].length;

Mtrx.isDiag = matrix =>
    Mtrx.isMtrxLike(matrix) &&
    matrix.length === matrix[0].length &&
    matrix.every((row, i) =>
        row.every((value, j) => i === j || value === 0)
    );

Mtrx.zeros = (rows, cols) =>
    new Mtrx(rows, cols, 0);

Mtrx.ones = (rows, cols) =>
    new Mtrx(rows, cols, 1);

Mtrx.eye = n =>
    new Mtrx(n, n, (i, j) => i === j ? 1 : 0);

Mtrx.diag = values =>
    new Mtrx(values);

Mtrx.add = (a, b) => {
    return a.map((row, i) =>
        row.map((value, j) => value + b[i][j])
    );
};

Mtrx.mul = (a, b) => {
    if (typeof b === 'number') {
        return a.map(row =>
            row.map(value => value * b)
        );
    }

    return a.map(row =>
        b[0].map((_, j) =>
            row.reduce((sum, value, k) =>
                sum + value * b[k][j], 0
            )
        )
    );
};

function inverse(matrix) {
    const n = matrix.length;

    const augmented = matrix.map((row, i) => [
        ...row,
        ...Array.from({ length: n }, (_, j) =>
            i === j ? 1 : 0
        )
    ]);

    for (let i = 0; i < n; i++) {
        const pivot = findPivot(augmented, i, i);

        if (Math.abs(augmented[pivot][i]) < EPSILON) {
            throw new Error('Matrix is singular');
        }

        swapRows(augmented, i, pivot);

        const divisor = augmented[i][i];

        augmented[i] = augmented[i].map(value =>
            value / divisor
        );

        for (let j = 0; j < n; j++) {
            if (j === i) continue;

            const factor = augmented[j][i];

            augmented[j] = augmented[j].map((value, k) =>
                value - factor * augmented[i][k]
            );
        }
    }

    return augmented.map(row => row.slice(n));
}

Mtrx.div = (a, b) =>
    Mtrx.mul(a, inverse(b));

module.exports = Mtrx;
