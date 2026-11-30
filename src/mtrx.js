const instances = new WeakSet();

function Mtrx(rows, cols, value) {
    let matrix;

    if (Array.isArray(rows)) {
        if (Array.isArray(rows[0])) {
            matrix = rows.map(row => [...row]);
        } else {
            matrix = rows.map((item, i) =>
                rows.map((_, j) => i === j ? item : 0)
            );
        }
    } else {
        rows = rows === undefined ? 1 : rows;
        cols = cols === undefined ? rows : cols;

        matrix = Array.from({ length: rows }, (_, i) =>
            Array.from({ length: cols }, (_, j) => {
                if (typeof value === 'function') return value(i, j);
                return value === undefined ? Math.random() : value;
            })
        );
    }

    instances.add(matrix);

    Object.defineProperties(matrix, {
        rows: { get: () => matrix.length },
        cols: { get: () => matrix[0].length },
        get: {
            value: (i, j) => matrix[i][j]
        },
        set: {
            value: (i, j, val) => {
                matrix[i][j] = val;
            }
        },
        det: {
            get: () => determinant(matrix)
        },
        rank: {
            get: () => matrixRank(matrix)
        }
    });

    return matrix;
}

function determinant(matrix) {
    const n = matrix.length;

    if (n !== matrix[0].length) return NaN;
    if (n === 1) return matrix[0][0];
    if (n === 2) {
        return matrix[0][0] * matrix[1][1] -
               matrix[0][1] * matrix[1][0];
    }

    let result = 0;

    for (let j = 0; j < n; j++) {
        const minor = matrix.slice(1).map(row =>
            row.filter((_, col) => col !== j)
        );

        result += (-1) ** j * matrix[0][j] * determinant(minor);
    }

    return result;
}

function matrixRank(matrix) {
    const a = matrix.map(row => [...row]);
    const rows = a.length;
    const cols = a[0].length;

    let rank = 0;

    for (let col = 0; col < cols && rank < rows; col++) {
        let pivot = rank;

        for (let i = rank + 1; i < rows; i++) {
            if (Math.abs(a[i][col]) > Math.abs(a[pivot][col])) {
                pivot = i;
            }
        }

        if (Math.abs(a[pivot][col]) < 1e-10) continue;

        [a[rank], a[pivot]] = [a[pivot], a[rank]];

        const divisor = a[rank][col];

        for (let j = col; j < cols; j++) {
            a[rank][j] /= divisor;
        }

        for (let i = 0; i < rows; i++) {
            if (i === rank) continue;

            const factor = a[i][col];

            for (let j = col; j < cols; j++) {
                a[i][j] -= factor * a[rank][j];
            }
        }

        rank++;
    }

    return rank;
}

Mtrx.zeros = (rows, cols) =>
    new Mtrx(rows, cols, 0);

Mtrx.ones = (rows, cols) =>
    new Mtrx(rows, cols, 1);

Mtrx.eye = n =>
    new Mtrx(n, n, (i, j) => i === j ? 1 : 0);

Mtrx.diag = array =>
    new Mtrx(array);

Mtrx.isMtrx = matrix =>
    Array.isArray(matrix) && instances.has(matrix);

Mtrx.isMtrxLike = matrix =>
    Array.isArray(matrix) &&
    matrix.length > 0 &&
    matrix.every(row =>
        Array.isArray(row) &&
        row.length === matrix[0].length
    );

Mtrx.isDiag = matrix => {
    if (!Mtrx.isMtrxLike(matrix) ||
        matrix.length !== matrix[0].length) {
        return false;
    }

    return matrix.every((row, i) =>
        row.every((value, j) => i === j || value === 0)
    );
};

Mtrx.isSameShape = (a, b) =>
    Mtrx.isMtrxLike(a) &&
    Mtrx.isMtrxLike(b) &&
    a.length === b.length &&
    a[0].length === b[0].length;

Mtrx.add = (a, b) =>
    a.map((row, i) =>
        row.map((value, j) => value + b[i][j])
    );

Mtrx.mul = (a, b) => {
    if (typeof b === 'number') {
        return a.map(row => row.map(value => value * b));
    }

    return a.map(row =>
        b[0].map((_, j) =>
            row.reduce((sum, value, k) =>
                sum + value * b[k][j], 0
            )
        )
    );
};

Mtrx.div = (a, b) => {
    const n = b.length;

    const augmented = b.map((row, i) => [
        ...row,
        ...Array.from({ length: n }, (_, j) => i === j ? 1 : 0)
    ]);

    for (let i = 0; i < n; i++) {
        let pivot = i;

        for (let j = i + 1; j < n; j++) {
            if (Math.abs(augmented[j][i]) >
                Math.abs(augmented[pivot][i])) {
                pivot = j;
            }
        }

        if (Math.abs(augmented[pivot][i]) < 1e-10) {
            throw new Error('Matrix is singular');
        }

        [augmented[i], augmented[pivot]] =
            [augmented[pivot], augmented[i]];

        const divisor = augmented[i][i];

        augmented[i] = augmented[i].map(x => x / divisor);

        for (let j = 0; j < n; j++) {
            if (j === i) continue;

            const factor = augmented[j][i];

            augmented[j] = augmented[j].map((x, k) =>
                x - factor * augmented[i][k]
            );
        }
    }

    const inverse = augmented.map(row => row.slice(n));

    return Mtrx.mul(a, inverse);
};

module.exports = Mtrx;
