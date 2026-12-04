// Template: difference table (guess a polynomial from small cases)
// Signal: a brute force printed f(1), f(2), ..., f(m) and you suspect the answer is a polynomial in n
//         (counting pairs, cells, regions on an n x n board: "a formula in n").
// Assumes: 0-based vector f with f[i] = f(i + 1), the value for n = i + 1; exact integers (long long);
//          the values printed by your brute force start at n = 1.
// Exposes:
//   difference_table(f)       rows[0] = f, rows[j][i] = rows[j - 1][i + 1] - rows[j - 1][i]
//   guess_degree(f, checks)   smallest d whose row d is constant on at least `checks` entries
//                             (default 3), or -1 when no row qualifies: a GUESS, never a proof
//   newton_value(rows, d, n)  the degree-d polynomial through f(1..d+1) at any integer n:
//                             sum over j <= d of C(n - 1, j) * rows[j][0] (Newton's forward formula)
// Complexity: O(m^2) time and memory for m values; newton_value is O(d).
// Main trap: a row with one or two entries is always "constant"; a guess needs spare values (checks),
//            and a guess that passes them is still only a conjecture until you prove it.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/small-cases-and-patterns/

#include <iostream>
#include <vector>

using namespace std;

vector<vector<long long>> difference_table(const vector<long long> &f) {
    vector<vector<long long>> rows = {f};
    while (rows.back().size() > 1) {
        const vector<long long> &p = rows.back();
        vector<long long> next(p.size() - 1);
        for (size_t i = 0; i + 1 < p.size(); ++i) next[i] = p[i + 1] - p[i];
        rows.push_back(next);
    }
    return rows;
}

int guess_degree(const vector<long long> &f, size_t checks = 3) {
    vector<long long> row = f;                          // row d of the difference table
    for (int d = 0; row.size() >= checks; ++d) {
        bool constant = true;
        for (long long v : row) constant = constant && v == row[0];
        if (constant) return d;                         // the guess: a polynomial of degree d
        for (size_t i = 0; i + 1 < row.size(); ++i) row[i] = row[i + 1] - row[i];
        row.pop_back();                                 // the next row is one entry shorter
    }
    return -1;                                          // too few entries left to trust a constant row
}

long long newton_value(const vector<vector<long long>> &rows, int d, long long n) {
    __int128 sum = 0, c = 1;                            // c = C(n - 1, j), exact at every step
    for (int j = 0; j <= d; ++j) {
        if (j > 0) c = c * (n - j) / j;                 // C(x, j) = C(x, j - 1) * (x - j + 1) / j, x = n - 1
        sum += c * rows[j][0];
    }
    return (long long)sum;
}

int main() {
    // Reads f(1), f(2), ... until end of input (for example: ./brute <<< 8 | ./difference-table),
    // prints the table and, if a row is constant, the guess for the next values.
    vector<long long> f;
    for (long long v; cin >> v;) f.push_back(v);
    if (f.empty()) return 0;
    vector<vector<long long>> rows = difference_table(f);
    for (size_t j = 0; j < rows.size(); ++j) {
        cout << "row " << j << ':';
        for (long long v : rows[j]) cout << ' ' << v;
        cout << '\n';
    }
    int d = guess_degree(f);
    if (d < 0) {
        cout << "no constant row with 3 entries: not a polynomial of low degree (try a recurrence)\n";
        return 0;
    }
    cout << "guess: degree " << d << ", next values";
    for (long long n = (long long)f.size() + 1; n <= (long long)f.size() + 3; ++n) cout << ' ' << newton_value(rows, d, n);
    cout << " (check them with the brute force, then prove the formula)\n";
    return 0;
}
