// Brute force for Codeforces 123D String: count the occurrences of every distinct substring with a map,
// then add occ * (occ + 1) / 2 (the number of contiguous runs of an occurrence list of length occ).
#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    map<string, long long> occ;
    for (int i = 0; i < n; ++i)
        for (int len = 1; i + len <= n; ++len) ++occ[s.substr(i, len)];
    long long answer = 0;
    for (auto &[x, c] : occ) answer += c * (c + 1) / 2;
    cout << answer << '\n';
    return 0;
}
