// Brute force for Kattis Catalan Numbers: the defining recurrence C_n = sum_{i<n} C_i C_{n-1-i}, with numbers as
// decimal strings (one digit per cell, schoolbook multiplication and addition). O(x^2) big products: only for
// x up to about 150 (the generator's small and edge inputs).
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

string add(const string& x, const string& y) {
    string r;
    int i = (int)x.size() - 1, j = (int)y.size() - 1, c = 0;
    while (i >= 0 || j >= 0 || c) {
        int s = c + (i >= 0 ? x[i--] - '0' : 0) + (j >= 0 ? y[j--] - '0' : 0);
        r += char('0' + s % 10), c = s / 10;
    }
    reverse(r.begin(), r.end());
    return r;
}
string mul(const string& x, const string& y) {
    vector<int> d(x.size() + y.size(), 0);
    for (int i = (int)x.size() - 1; i >= 0; --i)
        for (int j = (int)y.size() - 1; j >= 0; --j) d[i + j + 1] += (x[i] - '0') * (y[j] - '0');
    for (int k = (int)d.size() - 1; k > 0; --k) d[k - 1] += d[k] / 10, d[k] %= 10;
    string r;
    for (int v : d) r += char('0' + v);
    size_t p = r.find_first_not_of('0');
    return p == string::npos ? "0" : r.substr(p);
}
int main() {
    int q;
    cin >> q;
    vector<int> xs(q);
    int mx = 0;
    for (int& x : xs) cin >> x, mx = max(mx, x);
    vector<string> c(mx + 1, "0");
    c[0] = "1";
    for (int n = 1; n <= mx; ++n)
        for (int i = 0; i < n; ++i) c[n] = add(c[n], mul(c[i], c[n - 1 - i]));
    for (int x : xs) cout << c[x] << '\n';
    return 0;
}
