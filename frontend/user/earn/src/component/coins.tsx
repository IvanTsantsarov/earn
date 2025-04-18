import React from 'react';

const CryptoAssets = () => {
  const assets = [
    {
      currency: 'BTC',
      balance: 0,
      availableBalance: 0,
      pendingDeposits: 0,
      balanceInEUR: 0,
      imgSrc: 'https://app.changex.io/assets/changex/img/currencies/btc.svg',
    },
    {
      currency: 'ETH',
      balance: 0,
      availableBalance: 0,
      pendingDeposits: 0,
      balanceInEUR: 0,
      imgSrc: 'https://app.changex.io/assets/changex/img/currencies/eth.svg',
    },
  ];

  return (
    <div className="bg-white rounded-lg mb-6 p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold text-alpha-800 text-base md:text-lg lg:text-2xl">
          Crypto Assets
        </h2>
      </div>
      <table className="flex flex-col overflow-hidden text-sm">
        <thead className="hidden border-b bg-beta-250 border-beta-350 lg:flex">
          <tr className="py-2.5 row">
            <th className="font-normal text-left min-w-15/100">Currency</th>
            <th className="font-normal text-left min-w-15/100">Balance</th>
            <th className="font-normal text-left min-w-20/100">Available Balance</th>
            <th className="font-normal text-left min-w-20/100">Pending Deposits</th>
            <th className="font-normal text-left min-w-15/100">Balance in EUR</th>
            <th className="font-normal text-right min-w-15/100">Actions</th>
          </tr>
        </thead>
        <tbody className="flex flex-col bg-white">
          {assets.map((asset, index) => (
            <tr
              key={asset.currency}
              className={`flex-col row p-0 lg:px-4 lg:py-3 border-b border-beta-350 lg:flex-row ${
                index % 2 === 0 ? 'lg:even:bg-beta-150 mb-4 lg:mb-0' : ''
              }`}
            >
              <td className="border-y border-beta-350 lg:border-0 flex items-center w-full px-2 py-3.5 lg:min-w-15/100 lg:pr-2 lg:mb-0 lg:py-0 lg:pl-0 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Currency</div>
                <div className="w-1/2 text-sm lg:text-left text-right lg:w-full flex justify-end lg:justify-start items-center">
                  <img src={asset.imgSrc} alt={asset.currency} className="lg:w-6 w-5" />
                  <span className="font-semibold ml-2">{asset.currency}</span>
                </div>
              </td>
              <td className="border-b border-beta-350 lg:border-0 flex items-center w-full px-2 py-3.5 lg:min-w-15/100 lg:pr-2 lg:mb-0 lg:py-0 lg:pl-0 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Balance</div>
                <div className="w-1/2 text-sm lg:text-left text-right lg:w-full">{asset.balance}</div>
              </td>
              <td className="border-b border-beta-350 lg:border-0 flex items-center w-full px-2 py-3.5 lg:min-w-20/100 lg:pr-2 lg:mb-0 lg:py-0 lg:pl-0 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Available Balance</div>
                <div className="w-1/2 text-sm lg:text-left text-right lg:w-full">
                  {asset.availableBalance}
                </div>
              </td>
              <td className="border-b border-beta-350 lg:border-0 flex items-center w-full px-2 py-3.5 lg:min-w-20/100 lg:pr-2 lg:mb-0 lg:py-0 lg:pl-0 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Pending Deposits</div>
                <div className="w-1/2 text-sm lg:text-left text-right lg:w-full">
                  {asset.pendingDeposits}
                </div>
              </td>
              <td className="border-b border-beta-350 lg:border-0 flex items-center w-full px-2 py-3.5 lg:min-w-15/100 lg:pr-2 lg:mb-0 lg:py-0 lg:pl-0 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Balance in EUR</div>
                <div className="w-1/2 text-sm lg:text-left text-right lg:w-full">
                  {asset.balanceInEUR}
                </div>
              </td>
              <td className="border-b border-beta-350 lg:border-0 flex items-center w-full px-2 py-3 lg:p-0 lg:min-w-15/100 even:bg-beta-200 lg:even:bg-transparent">
                <div className="w-1/2 text-sm text-left lg:hidden">Actions</div>
                <div className="flex items-center w-1/2 lg:w-full justify-end">
                  <div>
                    <div>
                      <div className="flex items-center">
                        <a
                          href="javascript:;"
                          title="Deposit"
                          className="mr-2 w-7 h-7 lg:border-gamma-100 btn lg:p-1 lg:border lg:rounded-lg lg:hover:bg-white lg:bg-gamma-100 lg:mr-0 lg:ml-2"
                        >
                          <svg
                            id="Layer_2"
                            data-name="Layer 2"
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            className="rotate-180"
                          >
                            <g id="Layer_1-2" data-name="Layer 1">
                              <g>
                                <rect
                                  className="cls-1"
                                  style={{ strokeWidth: 0, fill: 'none' }}
                                ></rect>
                                <g>
                                  <path
                                    d="M12,6.75c.14,0,.29.05.4.15l9.02,7.61c.19.16.27.43.18.67-.09.24-.32.4-.57.4h-5.44v6.09c0,.34-.27.61-.61.61h-5.95c-.34,0-.61-.27-.61-.61v-6.09H2.97c-.26,0-.49-.16-.57-.4-.09-.24-.01-.51.18-.67l9.02-7.61c.11-.1.25-.14.39-.14ZM12.26,7.67s0,0,0,0h0ZM11.75,7.68h0s0,0,0,0ZM19.91,14.56l-7.91-6.67-7.91,6.67h4.74c.34,0,.61.27.61.61v6.09h5.13v-6.09c0-.34.27-.61.61-.61h4.74ZM20.77,15.28h0s0,0,0,0Z"
                                    className="cls-2"
                                    style={{
                                      strokeWidth: 0,
                                      fill: 'rgb(52, 24, 216)',
                                    }}
                                  ></path>
                                  <path
                                    d="M23.48,11.77c-.28,0-.51-.23-.51-.51V2.74H1.03v8.53c0,.28-.23.51-.51.51S.01,11.55.01,11.27V2.33C.01,2,.28,1.72.62,1.72h22.76c.34,0,.61.27.61.61v8.93c0,.28-.23.51-.51.51Z"
                                    className="cls-2"
                                  ></path>
                                </g>
                              </g>
                            </g>
                          </svg>
                        </a>
                        <a
                          href="javascript:;"
                          title="Withdraw"
                          className="mr-2 w-7 h-7 lg:border-gamma-100 btn lg:p-1 lg:border lg:rounded-lg lg:hover:bg-white lg:bg-gamma-100 lg:mr-0 lg:ml-2"
                        >
                          <svg
                            id="Layer_2"
                            data-name="Layer 2"
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                          >
                            <g id="Layer_1-2" data-name="Layer 1">
                              <g>
                                <rect
                                  className="cls-1"
                                  style={{ strokeWidth: 0, fill: 'none' }}
                                ></rect>
                                <g>
                                  <path
                                    d="M12,6.75c.14,0,.29.05.4.15l9.02,7.61c.19.16.27.43.18.67-.09.24-.32.4-.57.4h-5.44v6.09c0,.34-.27.61-.61.61h-5.95c-.34,0-.61-.27-.61-.61v-6.09H2.97c-.26,0-.49-.16-.57-.4-.09-.24-.01-.51.18-.67l9.02-7.61c.11-.1.25-.14.39-.14ZM12.26,7.67s0,0,0,0h0ZM11.75,7.68h0s0,0,0,0ZM19.91,14.56l-7.91-6.67-7.91,6.67h4.74c.34,0,.61.27.61.61v6.09h5.13v-6.09c0-.34.27-.61.61-.61h4.74ZM20.77,15.28h0s0,0,0,0Z"
                                    className="cls-2"
                                    style={{
                                      strokeWidth: 0,
                                      fill: 'rgb(52, 24, 216)',
                                    }}
                                  ></path>
                                  <path
                                    d="M23.48,11.77c-.28,0-.51-.23-.51-.51V2.74H1.03v8.53c0,.28-.23.51-.51.51S.01,11.55.01,11.27V2.33C.01,2,.28,1.72.62,1.72h22.76c.34,0,.61.27.61.61v8.93c0,.28-.23.51-.51.51Z"
                                    className="cls-2"
                                  ></path>
                                </g>
                              </g>
                            </g>
                          </svg>
                        </a>
                        <a
                          href="javascript:;"
                          title="Trade"
                          className="w-7 h-7 lg:border-gamma-100 btn lg:p-1 lg:border lg:rounded-lg lg:hover:bg-white lg:bg-gamma-100 lg:mr-0 lg:ml-2"
                        >
                          <svg
                            id="Layer_2"
                            data-name="Layer 2"
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                          >
                            <g id="Layer_1-2" data-name="Layer 1">
                              <g>
                                <rect
                                  className="cls-1"
                                  style={{ strokeWidth: 0, fill: 'none' }}
                                ></rect>
                                <g>
                                  <path
                                    d="M16.2,17.7c-.11,0-.22-.03-.32-.1-.23-.18-.28-.51-.1-.74,1.57-1.94,3.86-3.05,6.33-3.05h.62l-2.02-2.02c-.2-.2-.2-.52,0-.72s.52-.2.72,0l2.91,2.91c.15.15.19.36.11.55-.08.19-.26.31-.47.31h-.62c-2.28,0-4.39,.98-5.81,2.7-.1,.13-.25,.19-.4,.19ZM7.18,21.23c-2.28,0-4.39-.98-5.81-2.7-.18-.23-.13-.56,.1-.74,.23-.18,.56-.13,.74,.1,1.57,1.94,3.86,3.05,6.33,3.05h.62l-2.02-2.02c-.2-.2-.2-.52,0-.72s.52-.2,.72,0l2.91,2.91c.15,.15,.19,.36,.11,.55-.08,.19-.26,.31-.47,.31h-.62ZM7.8,10.65h-.62c-2.28,0-4.39-.98-5.81-2.7-.18-.23-.13-.56,.1-.74,.23-.18,.56-.13,.74,.1,1.57,1.94,3.86,3.05,6.33,3.05h.62l-2.02-2.02c-.2-.2-.2-.52,0-.72s.52-.2,.72,0l2.91,2.91c.15,.15,.19,.36,.11,.55-.08,.19-.26,.31-.47,.31ZM20.75,6.12c-.11,0-.22-.03-.32-.1-1.57-1.94-3.86-3.05-6.33-3.05h-.62l2.02,2.02c.2,.2,.2,.52,0,.72s-.52,.2-.72,0l-2.91-2.91c-.15-.15-.19-.36-.11-.55,.08-.19,.26-.31,.47-.31h.62c2.28,0,4.39,.98,5.81,2.7,.18,.23,.13,.56-.1,.74-.1,.08-.21,.12-.32,.12Z"
                                    className="cls-2"
                                    style={{
                                      strokeWidth: 0,
                                      fill: 'rgb(52, 24, 216)',
                                    }}
                                  ></path>
                                  <path
                                    d="M15.21,22.28H8.77c-.28,0-.51-.23-.51-.51s.23-.51,.51-.51h6.44c.28,0,.51,.23,.51,.51s-.23,.51-.51,.51Z"
                                    className="cls-2"
                                  ></path>
                                  <path
                                    d="M15.21,2.83H8.77c-.28,0-.51-.23-.51-.51s.23-.51,.51-.51h6.44c.28,0,.51,.23,.51,.51s-.23,.51-.51,.51Z"
                                    className="cls-2"
                                  ></path>
                                </g>
                              </g>
                            </g>
                          </svg>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CryptoAssets;
