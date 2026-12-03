// Brute force for CSES 2103 Counting Patterns: for each pattern, the number of starts i with text.compare(i, |p|, p) == 0.
// O(k * n * m); obviously correct; fine for the small and edge inputs of countingpatterns.gen.cpp.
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
        long long c = 0;
        for (size_t i = 0; i + p.size() <= text.size(); ++i) c += text.compare(i, p.size(), p) == 0;
        cout << c << '\n';
    }
    return 0;
}
