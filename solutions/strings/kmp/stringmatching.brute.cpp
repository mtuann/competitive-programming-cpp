// Brute force for CSES 1753 String Matching: try every start and compare character by character,
// O(n·m). Obviously correct; fine for the small and edge inputs of stringmatching.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string t, p;
    cin >> t >> p;
    long long count = 0;
    for (size_t i = 0; i + p.size() <= t.size(); ++i) {
        size_t k = 0;
        while (k < p.size() && t[i + k] == p[k]) ++k;
        if (k == p.size()) ++count;
    }
    cout << count << '\n';
    return 0;
}
