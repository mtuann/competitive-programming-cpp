// Brute force for CSES 2104 Pattern Positions: for each pattern, the first start found by text.find(p), printed 1-based, or -1.
// O(k * n * m); obviously correct; fine for the small and edge inputs of patternpositions.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text;
    int k;
    cin >> text >> k;
    for (int q = 0; q < k; ++q) {
        string p;
        cin >> p;
        size_t at = text.find(p);
        cout << (at == string::npos ? -1LL : (long long)at + 1) << '\n';
    }
    return 0;
}
