// Brute force for Addition of Big Integers: one decimal digit per cell (base 10, not 10^9), signs handled
// by cases on paper: same sign -> add digits; different signs -> subtract the smaller magnitude from the
// larger, found by comparing lengths and then the strings. No limb code is shared with the solution.
#include <algorithm>
#include <iostream>
#include <string>
using namespace std;

string strip(string s) {  // remove leading zeros, "" -> "0"
    size_t k = 0;
    while (k + 1 < s.size() && s[k] == '0') ++k;
    return s.substr(k);
}
bool less_mag(const string& x, const string& y) {  // x, y stripped
    if (x.size() != y.size()) return x.size() < y.size();
    return x < y;
}
string add_mag(string x, string y) {
    string r;
    int i = (int)x.size() - 1, j = (int)y.size() - 1, c = 0;
    while (i >= 0 || j >= 0 || c) {
        int s = c + (i >= 0 ? x[i--] - '0' : 0) + (j >= 0 ? y[j--] - '0' : 0);
        r += char('0' + s % 10);
        c = s / 10;
    }
    reverse(r.begin(), r.end());
    return strip(r);
}
string sub_mag(string x, string y) {  // x >= y
    string r;
    int i = (int)x.size() - 1, j = (int)y.size() - 1, b = 0;
    while (i >= 0) {
        int s = (x[i--] - '0') - b - (j >= 0 ? y[j--] - '0' : 0);
        b = 0;
        if (s < 0) s += 10, b = 1;
        r += char('0' + s);
    }
    reverse(r.begin(), r.end());
    return strip(r);
}
int main() {
    int t;
    cin >> t;
    while (t--) {
        string a, b;
        cin >> a >> b;
        bool na = a[0] == '-', nb = b[0] == '-';
        string ma = strip(na ? a.substr(1) : a), mb = strip(nb ? b.substr(1) : b);
        string mag;
        bool neg;
        if (na == nb) mag = add_mag(ma, mb), neg = na;
        else if (less_mag(ma, mb)) mag = sub_mag(mb, ma), neg = nb;
        else mag = sub_mag(ma, mb), neg = na;
        if (mag == "0") neg = false;
        cout << (neg ? "-" : "") << mag << '\n';
    }
    return 0;
}
